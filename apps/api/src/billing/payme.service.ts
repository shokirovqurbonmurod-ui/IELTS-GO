import { Injectable } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { BillingService, type Tx } from './billing.service.js';

/**
 * Payme (Paycom) Merchant API — JSON-RPC 2.0 over HTTPS, called by Payme.
 * https://developer.help.paycom.uz/metody-merchant-api/
 * Always answers HTTP 200 with either `result` or `error`.
 */
const TIMEOUT_MS = 12 * 3600 * 1000;
type RpcError = { code: number; message: { ru: string; uz: string; en: string }; data?: string };
const err = (code: number, en: string, uz: string, ru: string, data?: string): RpcError => ({ code, message: { en, uz, ru }, ...(data ? { data } : {}) });
const E = {
  auth: () => err(-32504, 'Insufficient privileges', 'Ruxsat yo‘q', 'Недостаточно привилегий'),
  method: () => err(-32601, 'Method not found', 'Metod topilmadi', 'Метод не найден'),
  parse: () => err(-32600, 'Invalid request', 'Noto‘g‘ri so‘rov', 'Неверный запрос'),
  amount: () => err(-31001, 'Wrong amount', 'Summa noto‘g‘ri', 'Неверная сумма'),
  noOrder: () => err(-31050, 'Order not found', 'Buyurtma topilmadi', 'Заказ не найден', 'order_id'),
  orderBusy: () => err(-31051, 'Order is already being paid or paid', 'Buyurtma to‘lanmoqda yoki to‘langan', 'Заказ уже оплачивается или оплачен', 'order_id'),
  noTxn: () => err(-31003, 'Transaction not found', 'Tranzaksiya topilmadi', 'Транзакция не найдена'),
  cantPerform: () => err(-31008, 'Unable to perform operation', 'Amalni bajarib bo‘lmaydi', 'Невозможно выполнить операцию'),
  cantCancel: () => err(-31007, 'Order is fulfilled and cannot be cancelled', 'Xizmat ko‘rsatilgan, bekor qilib bo‘lmaydi', 'Услуга оказана, отмена невозможна'),
};
class Rpc extends Error {
  constructor(public readonly error: RpcError) {
    super(error.message.en);
  }
}

interface Params {
  id?: string;
  time?: number;
  amount?: number;
  account?: { order_id?: string };
  reason?: number;
  from?: number;
  to?: number;
}

@Injectable()
export class PaymeService {
  constructor(private readonly billing: BillingService) {}

  authorized(header: string | undefined): boolean {
    const key = env().PAYME_KEY;
    if (!key || !header?.startsWith('Basic ')) return false;
    const got = Buffer.from(header.slice(6).trim(), 'base64');
    const want = Buffer.from(`Paycom:${key}`);
    return got.length === want.length && timingSafeEqual(got, want);
  }

  async handle(header: string | undefined, body: { id?: unknown; method?: unknown; params?: Params }) {
    const id = body?.id ?? null;
    if (!this.authorized(header)) return { jsonrpc: '2.0', id, error: E.auth() };
    if (typeof body?.method !== 'string' || typeof body.params !== 'object' || body.params === null) return { jsonrpc: '2.0', id, error: E.parse() };
    try {
      const result = await this.dispatch(body.method, body.params);
      return { jsonrpc: '2.0', id, result };
    } catch (e) {
      if (e instanceof Rpc) return { jsonrpc: '2.0', id, error: e.error };
      throw e;
    }
  }

  private dispatch(method: string, p: Params) {
    switch (method) {
      case 'CheckPerformTransaction':
        return this.checkPerform(p);
      case 'CreateTransaction':
        return this.create(p);
      case 'PerformTransaction':
        return this.perform(p);
      case 'CancelTransaction':
        return this.cancel(p);
      case 'CheckTransaction':
        return this.check(p);
      case 'GetStatement':
        return this.statement(p);
      default:
        throw new Rpc(E.method());
    }
  }

  private get db() {
    return this.billing.db;
  }

  private async orderFor(p: Params, tx: Tx | BillingService['db'] = this.db) {
    const orderId = p.account?.order_id;
    if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) throw new Rpc(E.noOrder());
    const order = await tx.payment.findUnique({ where: { id: orderId } });
    if (!order || order.provider !== 'payme' || !BillingService.isPaidPlan(order.planKey)) throw new Rpc(E.noOrder());
    if (order.amount !== p.amount) throw new Rpc(E.amount());
    return order;
  }

  private async checkPerform(p: Params) {
    const order = await this.orderFor(p);
    if (order.status !== 'PENDING' || order.providerState === 1) throw new Rpc(E.orderBusy());
    return { allow: true };
  }

  private view(o: { id: string; providerTime: bigint | null; performedAt: Date | null; canceledAt: Date | null; providerState: number | null; cancelReason: number | null }) {
    return {
      create_time: Number(o.providerTime ?? 0),
      perform_time: o.performedAt?.getTime() ?? 0,
      cancel_time: o.canceledAt?.getTime() ?? 0,
      transaction: o.id,
      state: o.providerState ?? 0,
      reason: o.cancelReason ?? null,
    };
  }

  private lock(tx: Tx, key: string) {
    return tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`payme:${key}`}))`;
  }

  private async create(p: Params) {
    if (!p.id) throw new Rpc(E.parse());
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, p.account?.order_id ?? p.id!);
      const existing = await tx.payment.findFirst({ where: { provider: 'payme', providerTxnId: p.id } });
      if (existing) {
        if (existing.providerState !== 1) throw new Rpc(E.cantPerform());
        if (Date.now() - Number(existing.providerTime) > TIMEOUT_MS) {
          await tx.payment.update({ where: { id: existing.id }, data: { providerState: -1, cancelReason: 4, canceledAt: new Date(), status: 'FAILED' } });
          throw new Rpc(E.cantPerform());
        }
        return { create_time: Number(existing.providerTime), transaction: existing.id, state: 1 };
      }
      const order = await this.orderFor(p, tx);
      if (order.status !== 'PENDING' || order.providerTxnId) throw new Rpc(E.orderBusy());
      const now = Date.now();
      await tx.payment.update({ where: { id: order.id }, data: { providerTxnId: p.id, providerState: 1, providerTime: BigInt(now) } });
      return { create_time: now, transaction: order.id, state: 1 };
    });
  }

  private async perform(p: Params) {
    if (!p.id) throw new Rpc(E.parse());
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, p.id!);
      const o = await tx.payment.findFirst({ where: { provider: 'payme', providerTxnId: p.id } });
      if (!o) throw new Rpc(E.noTxn());
      if (o.providerState === 2) return { transaction: o.id, perform_time: o.performedAt!.getTime(), state: 2 };
      if (o.providerState !== 1) throw new Rpc(E.cantPerform());
      if (Date.now() - Number(o.providerTime) > TIMEOUT_MS) {
        await tx.payment.update({ where: { id: o.id }, data: { providerState: -1, cancelReason: 4, canceledAt: new Date(), status: 'FAILED' } });
        throw new Rpc(E.cantPerform());
      }
      const now = new Date();
      await this.billing.fulfil(tx, o.id, now);
      await tx.payment.update({ where: { id: o.id }, data: { providerState: 2, performedAt: now } });
      return { transaction: o.id, perform_time: now.getTime(), state: 2 };
    });
  }

  private async cancel(p: Params) {
    if (!p.id) throw new Rpc(E.parse());
    return this.db.$transaction(async (tx) => {
      await this.lock(tx, p.id!);
      const o = await tx.payment.findFirst({ where: { provider: 'payme', providerTxnId: p.id } });
      if (!o) throw new Rpc(E.noTxn());
      if (o.providerState === 1) {
        const now = new Date();
        await tx.payment.update({ where: { id: o.id }, data: { providerState: -1, cancelReason: p.reason ?? null, canceledAt: now, status: 'FAILED' } });
        return { transaction: o.id, cancel_time: now.getTime(), state: -1 };
      }
      if (o.providerState === 2) throw new Rpc(E.cantCancel()); // the subscription was already granted
      return { transaction: o.id, cancel_time: o.canceledAt?.getTime() ?? 0, state: o.providerState };
    });
  }

  private async check(p: Params) {
    const o = await this.db.payment.findFirst({ where: { provider: 'payme', providerTxnId: p.id ?? '' } });
    if (!o) throw new Rpc(E.noTxn());
    return this.view(o);
  }

  private async statement(p: Params) {
    const rows = await this.db.payment.findMany({
      where: { provider: 'payme', providerTxnId: { not: null }, providerTime: { gte: BigInt(p.from ?? 0), lte: BigInt(p.to ?? Date.now()) } },
      orderBy: { providerTime: 'asc' },
    });
    return {
      transactions: rows.map((o) => ({
        id: o.providerTxnId,
        time: Number(o.providerTime),
        amount: o.amount,
        account: { order_id: o.id },
        ...this.view(o),
      })),
    };
  }
}
