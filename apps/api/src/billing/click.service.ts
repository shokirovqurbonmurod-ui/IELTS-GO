import { Injectable } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { BillingService } from './billing.service.js';

/**
 * Click SHOP API (Prepare / Complete), called by Click with form-encoded bodies.
 * https://docs.click.uz/click-api-request/
 */
export interface ClickBody {
  click_trans_id?: string;
  service_id?: string;
  click_paydoc_id?: string;
  merchant_trans_id?: string;
  merchant_prepare_id?: string;
  amount?: string;
  action?: string;
  error?: string;
  error_note?: string;
  sign_time?: string;
  sign_string?: string;
}

const md5 = (s: string) => createHash('md5').update(s).digest('hex');

@Injectable()
export class ClickService {
  constructor(private readonly billing: BillingService) {}

  private signOk(b: ClickBody, action: 0 | 1) {
    const e = env();
    if (!e.CLICK_SECRET_KEY || !b.sign_string) return false;
    const raw = `${b.click_trans_id}${b.service_id}${e.CLICK_SECRET_KEY}${b.merchant_trans_id}${action === 1 ? (b.merchant_prepare_id ?? '') : ''}${b.amount}${b.action}${b.sign_time}`;
    const want = Buffer.from(md5(raw));
    const got = Buffer.from(String(b.sign_string).toLowerCase());
    return want.length === got.length && timingSafeEqual(want, got);
  }

  private reply(b: ClickBody, error: number, note: string, extra: Record<string, unknown> = {}) {
    return { click_trans_id: b.click_trans_id ?? null, merchant_trans_id: b.merchant_trans_id ?? null, ...extra, error, error_note: note };
  }

  private async load(b: ClickBody) {
    const id = b.merchant_trans_id ?? '';
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const o = await this.billing.db.payment.findUnique({ where: { id } });
    return o && o.provider === 'click' && BillingService.isPaidPlan(o.planKey) ? o : null;
  }

  private amountOk(b: ClickBody, tiyin: number) {
    const v = Number(b.amount);
    return Number.isFinite(v) && Math.round(v * 100) === tiyin;
  }

  async prepare(b: ClickBody) {
    if (String(b.service_id) !== env().CLICK_SERVICE_ID || b.action !== '0' || !this.signOk(b, 0)) return this.reply(b, -1, 'SIGN CHECK FAILED!');
    const o = await this.load(b);
    if (!o) return this.reply(b, -5, 'Order does not exist');
    if (!this.amountOk(b, o.amount)) return this.reply(b, -2, 'Incorrect parameter amount');
    if (o.status === 'SUCCEEDED') return this.reply(b, -4, 'Already paid');
    if (o.status !== 'PENDING') return this.reply(b, -9, 'Transaction cancelled');
    // merchant_prepare_id must be numeric for Click: reuse the existing one on repeats.
    const prepareId = o.providerTime ?? BigInt(Date.now());
    await this.billing.db.payment.update({ where: { id: o.id }, data: { providerTxnId: String(b.click_trans_id), providerTime: prepareId, providerState: 1 } });
    return this.reply(b, 0, 'Success', { merchant_prepare_id: Number(prepareId) });
  }

  async complete(b: ClickBody) {
    if (String(b.service_id) !== env().CLICK_SERVICE_ID || b.action !== '1' || !this.signOk(b, 1)) return this.reply(b, -1, 'SIGN CHECK FAILED!');
    const o = await this.load(b);
    if (!o) return this.reply(b, -5, 'Order does not exist');
    if (!o.providerTime || String(o.providerTime) !== String(b.merchant_prepare_id) || o.providerTxnId !== String(b.click_trans_id)) {
      return this.reply(b, -6, 'Transaction does not exist');
    }
    if (!this.amountOk(b, o.amount)) return this.reply(b, -2, 'Incorrect parameter amount');
    if (o.status === 'SUCCEEDED') return this.reply(b, -4, 'Already paid', { merchant_confirm_id: Number(o.providerTime) });
    if (o.status !== 'PENDING') return this.reply(b, -9, 'Transaction cancelled');
    if (Number(b.error) < 0) {
      await this.billing.db.payment.update({ where: { id: o.id }, data: { status: 'FAILED', providerState: -1, canceledAt: new Date() } });
      return this.reply(b, -9, 'Transaction cancelled');
    }
    await this.billing.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`click:${o.id}`}))`;
      await this.billing.fulfil(tx, o.id);
      await tx.payment.update({ where: { id: o.id }, data: { providerState: 2, performedAt: new Date() } });
    });
    return this.reply(b, 0, 'Success', { merchant_confirm_id: Number(o.providerTime) });
  }
}
