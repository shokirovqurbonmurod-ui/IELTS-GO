import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  PLAN_RANK,
  TRIAL_DAYS,
  addMonths,
  orderAmountUzs,
  type AdminPromo,
  type BillingMe,
  type CheckoutResponse,
  type CreateOrderDto,
  type CreatePromoDto,
  type PaidPlan,
  type PaymentProvider,
  type PlanKey,
  type PromoQuote,
  type PromoQuoteDto,
} from '@ea/shared';
import { Prisma } from '@ea/database';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { env } from '../config/env.js';

export type Tx = Prisma.TransactionClient;
const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  get db() {
    return this.prisma.client;
  }

  providers(): Record<PaymentProvider, boolean> {
    const e = env();
    return {
      payme: !!(e.PAYME_MERCHANT_ID && e.PAYME_KEY),
      click: !!(e.CLICK_SERVICE_ID && e.CLICK_MERCHANT_ID && e.CLICK_SECRET_KEY),
    };
  }

  /**
   * The Free-plan limit (unit 1 of each course) is enforced only once a learner can actually pay;
   * until a provider is connected every unit stays open.
   */
  paywallActive(): boolean {
    const p = this.providers();
    return p.payme || p.click;
  }

  /** True when the learner has an active paid plan or trial (any rank above Free). */
  async hasPaidAccess(userId: string, now = new Date()): Promise<boolean> {
    return !!(await this.activeSubscription(userId, now));
  }

  /** The learner's current plan (FREE when there is no active subscription or trial). */
  async planKey(userId: string, now = new Date()): Promise<PlanKey> {
    return ((await this.activeSubscription(userId, now))?.plan.key as PlanKey | undefined) ?? 'FREE';
  }

  /* ----------------------------- status ----------------------------- */

  private async activeSubscription(userId: string, now = new Date()) {
    const subs = await this.db.subscription.findMany({
      where: { userId, status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodEnd: { gt: now } },
      include: { plan: true },
    });
    return subs.sort((a, b) => PLAN_RANK[b.plan.key as PlanKey] - PLAN_RANK[a.plan.key as PlanKey])[0] ?? null;
  }

  async me(userId: string, now = new Date()): Promise<BillingMe> {
    const [sub, trial, payments] = await Promise.all([
      this.activeSubscription(userId, now),
      this.db.subscription.findFirst({ where: { userId, provider: 'trial' }, select: { id: true } }),
      this.db.payment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    return {
      plan: (sub?.plan.key as PlanKey | undefined) ?? 'FREE',
      status: sub ? (sub.status === 'TRIALING' ? 'TRIALING' : 'ACTIVE') : 'FREE',
      periodEnd: sub?.currentPeriodEnd.toISOString() ?? null,
      trialAvailable: !trial && !sub,
      providers: this.providers(),
      payments: payments.map((p) => ({
        id: p.id,
        planKey: p.planKey,
        months: p.months,
        amountUzs: Math.round(p.amount / 100),
        provider: p.provider,
        status: p.status,
        createdAt: p.createdAt.toISOString(),
        paidAt: p.paidAt?.toISOString() ?? null,
      })),
    };
  }

  async startTrial(userId: string, now = new Date()) {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`billing:${userId}`}))`;
      if (await tx.subscription.findFirst({ where: { userId, provider: 'trial' } })) {
        throw new ConflictException({ message: 'Trial already used', code: 'billing.trialUsed' });
      }
      if (await tx.subscription.findFirst({ where: { userId, status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodEnd: { gt: now } } })) {
        throw new ConflictException({ message: 'Subscription already active', code: 'billing.alreadyActive' });
      }
      const pro = await tx.plan.findUniqueOrThrow({ where: { key: 'PRO' } });
      const end = new Date(now.getTime() + TRIAL_DAYS * 86_400_000);
      await tx.subscription.create({
        data: { userId, planId: pro.id, status: 'TRIALING', currentPeriodStart: now, currentPeriodEnd: end, provider: 'trial', cancelAtPeriodEnd: true },
      });
      return { plan: 'PRO' as const, periodEnd: end.toISOString() };
    });
  }

  /* ------------------------------ promo ------------------------------ */

  private async promo(userId: string, code: string, now = new Date()) {
    const p = await this.db.promoCode.findUnique({ where: { code } });
    if (!p || !p.isActive) throw new ConflictException({ message: 'Unknown promo code', code: 'promo.invalid' });
    if (p.validUntil && p.validUntil <= now) throw new ConflictException({ message: 'Promo code expired', code: 'promo.expired' });
    if (p.maxUses != null && p.usedCount >= p.maxUses) throw new ConflictException({ message: 'Promo code used up', code: 'promo.expired' });
    if (await this.db.promoRedemption.findUnique({ where: { promoCodeId_userId: { promoCodeId: p.id, userId } } })) {
      throw new ConflictException({ message: 'Promo code already used', code: 'promo.used' });
    }
    return p;
  }

  async quote(userId: string, dto: PromoQuoteDto): Promise<PromoQuote> {
    const p = await this.promo(userId, dto.promoCode);
    return { percentOff: p.percentOff, amountUzs: orderAmountUzs(dto.plan, dto.months, p.percentOff), fullAmountUzs: orderAmountUzs(dto.plan, dto.months) };
  }

  /* ------------------------------ orders ----------------------------- */

  async createOrder(userId: string, dto: CreateOrderDto): Promise<CheckoutResponse> {
    if (!this.providers()[dto.provider]) {
      throw new ConflictException({ message: 'Payment provider is not connected yet', code: 'billing.providerUnavailable' });
    }
    const promo = dto.promoCode ? await this.promo(userId, dto.promoCode) : null;
    const amountUzs = orderAmountUzs(dto.plan, dto.months, promo?.percentOff ?? 0);
    const order = await this.db.payment.create({
      data: {
        userId,
        amount: amountUzs * 100, // tiyin
        provider: dto.provider,
        status: 'PENDING',
        planKey: dto.plan,
        months: dto.months,
        discountPct: promo?.percentOff ?? 0,
        promoCodeId: promo?.id ?? null,
      },
    });
    this.audit.log('billing.order', { actorId: userId, entityType: 'payment', entityId: order.id, metadata: { plan: dto.plan, months: dto.months, amountUzs, provider: dto.provider } });
    return { orderId: order.id, amountUzs, url: this.checkoutUrl(dto.provider, order.id, amountUzs) };
  }

  private checkoutUrl(provider: PaymentProvider, orderId: string, amountUzs: number) {
    const e = env();
    const back = `${e.WEB_URL.replace(/\/$/, '')}/billing?order=${orderId}`;
    if (provider === 'payme') {
      const params = `m=${e.PAYME_MERCHANT_ID};ac.order_id=${orderId};a=${amountUzs * 100};c=${back}`;
      return `${e.PAYME_CHECKOUT_URL.replace(/\/$/, '')}/${Buffer.from(params).toString('base64')}`;
    }
    const q = new URLSearchParams({
      service_id: e.CLICK_SERVICE_ID!,
      merchant_id: e.CLICK_MERCHANT_ID!,
      amount: String(amountUzs),
      transaction_param: orderId,
      return_url: back,
    });
    return `https://my.click.uz/services/pay?${q.toString()}`;
  }

  async order(userId: string, id: string) {
    const p = await this.db.payment.findFirst({ where: { id, userId } });
    if (!p) throw new NotFoundException({ message: 'Order not found', code: 'billing.orderNotFound' });
    return { id: p.id, status: p.status, planKey: p.planKey, months: p.months, amountUzs: Math.round(p.amount / 100) };
  }

  /**
   * Marks an order paid and grants the plan (inside the provider's transaction).
   * Same plan still active → the period is extended; otherwise a new period starts now and other plans end.
   */
  async fulfil(tx: Tx, paymentId: string, now = new Date()) {
    const pay = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (pay.status === 'SUCCEEDED') return;
    const plan = await tx.plan.findUniqueOrThrow({ where: { key: pay.planKey! } });
    const months = pay.months ?? 1;
    const current = await tx.subscription.findFirst({
      where: { userId: pay.userId, planId: plan.id, status: 'ACTIVE', currentPeriodEnd: { gt: now } },
      orderBy: { currentPeriodEnd: 'desc' },
    });
    let subscriptionId: string;
    if (current) {
      await tx.subscription.update({ where: { id: current.id }, data: { currentPeriodEnd: addMonths(current.currentPeriodEnd, months) } });
      subscriptionId = current.id;
    } else {
      await tx.subscription.updateMany({
        where: { userId: pay.userId, status: { in: ['ACTIVE', 'TRIALING'] }, currentPeriodEnd: { gt: now } },
        data: { status: 'CANCELED', currentPeriodEnd: now },
      });
      const sub = await tx.subscription.create({
        data: { userId: pay.userId, planId: plan.id, status: 'ACTIVE', currentPeriodStart: now, currentPeriodEnd: addMonths(now, months), provider: pay.provider, providerRef: pay.id },
      });
      subscriptionId = sub.id;
    }
    await tx.payment.update({ where: { id: pay.id }, data: { status: 'SUCCEEDED', paidAt: now, subscriptionId } });
    if (pay.promoCodeId) {
      try {
        await tx.promoRedemption.create({ data: { promoCodeId: pay.promoCodeId, userId: pay.userId, paymentId: pay.id } });
        await tx.promoCode.update({ where: { id: pay.promoCodeId }, data: { usedCount: { increment: 1 } } });
      } catch (e) {
        if (!isUnique(e)) throw e; // a learner who paid twice with the same code keeps both purchases
      }
    }
    this.audit.log('billing.paid', { actorId: pay.userId, entityType: 'payment', entityId: pay.id, metadata: { plan: pay.planKey, months, amount: pay.amount, provider: pay.provider } });
  }

  /* ------------------------------ admin ------------------------------ */

  async listPromos(): Promise<AdminPromo[]> {
    const rows = await this.db.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map((p) => ({ id: p.id, code: p.code, percentOff: p.percentOff, maxUses: p.maxUses, usedCount: p.usedCount, validUntil: p.validUntil?.toISOString() ?? null, isActive: p.isActive }));
  }

  async createPromo(actorId: string, dto: CreatePromoDto) {
    try {
      const p = await this.db.promoCode.create({
        data: { code: dto.code, percentOff: dto.percentOff, maxUses: dto.maxUses ?? null, validUntil: dto.validUntil ? new Date(dto.validUntil) : null },
      });
      this.audit.log('promo.create', { actorId, entityType: 'promo_code', entityId: p.id, metadata: { code: p.code, percentOff: p.percentOff } });
      return { id: p.id };
    } catch (e) {
      if (isUnique(e)) throw new ConflictException({ message: 'Code exists', code: 'promo.exists' });
      throw e;
    }
  }

  async togglePromo(actorId: string, id: string) {
    const p = await this.db.promoCode.findUnique({ where: { id } });
    if (!p) throw new NotFoundException({ message: 'Promo not found', code: 'promo.invalid' });
    await this.db.promoCode.update({ where: { id }, data: { isActive: !p.isActive } });
    this.audit.log('promo.toggle', { actorId, entityType: 'promo_code', entityId: id, metadata: { isActive: !p.isActive } });
    return { id, isActive: !p.isActive };
  }

  /** Paid plan helper for providers. */
  static isPaidPlan(k: string | null): k is PaidPlan {
    return k === 'BASIC' || k === 'PRO' || k === 'IELTS_PRO';
  }
}
