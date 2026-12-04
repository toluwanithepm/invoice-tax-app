import { formatKobo } from '@einv/shared';
import { button, day, eInvoiceHeader, esc, p, page, rows } from './layout';

/**
 * The email a business gets after paying for an E-Invoice subscription.
 * The sender is E-Invoice itself, so it uses E-Invoice's name and colour, not the customer's brand.
 */
export interface ReceiptEmailInput {
  legalName: string;
  tin?: string | null;
  planName: string;
  /** e.g. "monthly", "annual" */
  interval: string;
  /** All amounts in kobo. */
  amount: number;
  listPrice: number;
  credit: number;
  periodStart: Date;
  periodEnd: Date;
  paidAt: Date;
  receiptNumber: string;
  reference: string;
  /** Payment channel from the provider, e.g. "card", "bank_transfer". */
  channel?: string | null;
  billingUrl: string;
}

const BRAND = '#187a46';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const noStop = (s: string) => s.replace(/\.+$/, '');

function channelLabel(c?: string | null) {
  if (!c) return null;
  const known: Record<string, string> = { card: 'Card', bank: 'Bank account', bank_transfer: 'Bank transfer', ussd: 'USSD', mobile_money: 'Mobile money', qr: 'QR' };
  return known[c] ?? cap(c.replace(/_/g, ' '));
}

export function receiptEmailSubject(r: ReceiptEmailInput) {
  return `Receipt ${r.receiptNumber}: ${formatKobo(r.amount)} for E-Invoice ${r.planName}`;
}

export function receiptEmailText(r: ReceiptEmailInput) {
  const method = channelLabel(r.channel);
  return [
    'Hi,',
    '',
    `Thanks for your payment. We received ${formatKobo(r.amount)} for ${noStop(r.legalName)}'s E-Invoice ${r.planName} plan (${r.interval}), covering ${day(r.periodStart)} to ${day(r.periodEnd)}.`,
    '',
    `Receipt number: ${r.receiptNumber}`,
    `Date paid: ${day(r.paidAt)}`,
    r.credit > 0 && `Plan price: ${formatKobo(r.listPrice)}`,
    r.credit > 0 && `Credit for unused days: -${formatKobo(r.credit)}`,
    `Amount paid: ${formatKobo(r.amount)}`,
    method && `Payment method: ${method}`,
    `Payment reference: ${r.reference}`,
    '',
    `Download the PDF receipt from your billing page: ${r.billingUrl}`,
    '',
    "This receipt is for your E-Invoice subscription. It isn't a tax invoice.",
  ]
    .filter((l): l is string => typeof l === 'string')
    .join('\n');
}

export function receiptEmailHtml(r: ReceiptEmailInput) {
  const method = channelLabel(r.channel);
  const name = esc(noStop(r.legalName));

  const body = [
    p('Hi,'),
    p(
      `Thanks for your payment. We received <strong>${formatKobo(r.amount)}</strong> for ${name}'s E-Invoice ${esc(r.planName)} plan, ` +
        `covering ${day(r.periodStart)} to ${day(r.periodEnd)}.`,
    ),
    rows([
      ['Receipt number', esc(r.receiptNumber)],
      ['Date paid', day(r.paidAt)],
      ['Billed to', esc(r.legalName)],
      r.tin ? (['Tax ID (TIN)', esc(r.tin)] as const) : null,
      ['Plan', `${esc(r.planName)}, ${esc(r.interval)}`],
      method ? (['Payment method', esc(method)] as const) : null,
      ['Reference', esc(r.reference)],
      r.credit > 0 && (['Plan price', formatKobo(r.listPrice)] as const),
      r.credit > 0 && (['Credit for unused days', `&minus;${formatKobo(r.credit)}`] as const),
      ['Amount paid', formatKobo(r.amount), true],
    ]),
    button(r.billingUrl, 'Download PDF receipt', BRAND),
    p('The link opens your billing page, so you may need to sign in first.', 'font-size:13px;line-height:20px;color:#656d76;'),
  ].join('');

  return page({
    title: `Receipt ${r.receiptNumber}`,
    preheader: `We received ${formatKobo(r.amount)} for your E-Invoice ${r.planName} plan.`,
    header: eInvoiceHeader,
    body,
    footer: `This receipt is for your E-Invoice subscription. It isn't a tax invoice.<br />You're getting it because a payment was made for ${name} on E-Invoice.`,
  });
}
