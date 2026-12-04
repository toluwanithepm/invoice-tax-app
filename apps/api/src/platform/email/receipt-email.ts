import { formatKobo } from '@einv/shared';

/**
 * The email a business gets after paying for an E-Invoice subscription.
 * Same build rules as invoice-email.ts: table layout, inline styles, every user value escaped.
 * The sender is E-Invoice itself, so it uses E-Invoice's own colour, not the customer's brand.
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

const ACCENT = '#187a46';
const font = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const mono = `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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
    `Thank you. We received ${formatKobo(r.amount)} for ${r.legalName.replace(/\.+$/, '')}.`,
    '',
    `Receipt number: ${r.receiptNumber}`,
    `Date paid: ${day(r.paidAt)}`,
    `Plan: ${r.planName} (${r.interval})`,
    `Covers: ${day(r.periodStart)} to ${day(r.periodEnd)}`,
    r.credit > 0 && `Plan price: ${formatKobo(r.listPrice)}`,
    r.credit > 0 && `Credit for unused days: -${formatKobo(r.credit)}`,
    `Amount paid: ${formatKobo(r.amount)}`,
    method && `Payment method: ${method}`,
    `Payment reference: ${r.reference}`,
    '',
    `Download the PDF receipt from your billing page: ${r.billingUrl}`,
    '',
    'This receipt confirms payment for an E-Invoice subscription. It is not a tax invoice.',
  ]
    .filter((l): l is string => typeof l === 'string')
    .join('\n');
}

export function receiptEmailHtml(r: ReceiptEmailInput) {
  const name = esc(r.legalName);
  const method = channelLabel(r.channel);
  const preheader = `We received ${formatKobo(r.amount)} for ${r.legalName}. ${r.planName} plan, ${day(r.periodStart)} to ${day(r.periodEnd)}.`;

  const detail = (label: string, value: string, opts: { mono?: boolean } = {}) => `<tr>
      <td valign="top" style="padding:6px 16px 6px 0;font:14px/20px ${font};color:#6b7280;white-space:nowrap;">${label}</td>
      <td valign="top" align="right" style="padding:6px 0;font:14px/20px ${opts.mono ? mono : font};color:#0b0f17;word-break:break-word;">${value}</td>
    </tr>`;

  const money = (label: string, value: string, strong = false) => `<tr>
      <td style="padding:${strong ? '10px 0 0' : '4px 0'};font:${strong ? '600 15px' : '14px'}/20px ${font};color:${strong ? '#0b0f17' : '#6b7280'};">${label}</td>
      <td align="right" style="padding:${strong ? '10px 0 0' : '4px 0'};font:${strong ? '600 15px' : '14px'}/20px ${font};color:${strong ? '#0b0f17' : '#6b7280'};white-space:nowrap;">${value}</td>
    </tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>Receipt ${esc(r.receiptNumber)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f5f2;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">

    <!-- Brand -->
    <tr><td style="padding:0 4px 20px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td width="32" height="32" align="center" valign="middle" style="width:32px;height:32px;border-radius:8px;background:${ACCENT};color:#ffffff;font:700 14px ${font};">E</td>
        <td valign="middle" style="padding-left:10px;font:600 16px/22px ${font};color:#0b0f17;">E-Invoice</td>
      </tr></table>
    </td></tr>

    <!-- Card -->
    <tr><td style="background:#ffffff;border:1px solid #e8e9ec;border-radius:12px;overflow:hidden;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td height="4" style="height:4px;line-height:4px;font-size:0;background:${ACCENT};">&nbsp;</td></tr>

        <tr><td style="padding:28px 28px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="background:#f0f9f4;border:1px solid #b8e2cb;border-radius:999px;padding:4px 12px 4px 10px;font:600 12px/18px ${font};color:#13643a;">&#10003;&nbsp; Payment received</td>
          </tr></table>
        </td></tr>

        <tr><td style="padding:16px 28px 0;">
          <div style="font:700 32px/38px ${font};color:#0b0f17;letter-spacing:-0.5px;">${formatKobo(r.amount)}</div>
          <div style="margin-top:6px;font:14px/20px ${font};color:#4b5262;">
            Thank you. This pays for <strong style="color:#0b0f17;">${esc(r.planName)}</strong> (${esc(r.interval)}) for ${name}, from ${day(r.periodStart)} to ${day(r.periodEnd)}.
          </div>
        </td></tr>

        <!-- Button -->
        <tr><td style="padding:24px 28px 4px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="border-radius:8px;background:${ACCENT};">
              <a href="${esc(r.billingUrl)}" style="display:inline-block;padding:12px 22px;font:600 15px/20px ${font};color:#ffffff;text-decoration:none;border-radius:8px;">Download PDF receipt</a>
            </td>
          </tr></table>
          <div style="margin-top:8px;font:12px/18px ${font};color:#6b7280;">Opens your billing page. You may be asked to sign in.</div>
        </td></tr>

        <!-- Details -->
        <tr><td style="padding:24px 28px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e8e9ec;">
            <tr><td colspan="2" style="padding-top:10px;"></td></tr>
            ${detail('Receipt number', esc(r.receiptNumber), { mono: true })}
            ${detail('Date paid', day(r.paidAt))}
            ${detail('Billed to', name)}
            ${r.tin ? detail('Tax ID (TIN)', esc(r.tin), { mono: true }) : ''}
            ${detail('Plan', `${esc(r.planName)} &middot; ${esc(cap(r.interval))}`)}
            ${detail('Period', `${day(r.periodStart)} &ndash; ${day(r.periodEnd)}`)}
            ${method ? detail('Payment method', esc(method)) : ''}
            ${detail('Reference', esc(r.reference), { mono: true })}
          </table>
        </td></tr>

        <!-- Amounts -->
        <tr><td style="padding:12px 28px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td colspan="2" style="padding-top:8px;border-bottom:1px dashed #d5d8de;"></td></tr>
            <tr><td colspan="2" style="padding-top:6px;"></td></tr>
            ${r.credit > 0 ? money('Plan price', formatKobo(r.listPrice)) : ''}
            ${r.credit > 0 ? money('Credit for unused days', `&minus;${formatKobo(r.credit)}`) : ''}
            ${money('Amount paid', formatKobo(r.amount), true)}
          </table>
        </td></tr>
      </table>
    </td></tr>

    <!-- Footer -->
    <tr><td style="padding:20px 8px 0;font:12px/18px ${font};color:#6b7280;">
      This receipt confirms payment for an E-Invoice subscription. It is not a tax invoice.<br /><br />
      You're getting this because a payment was made for ${name} on E-Invoice.
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;
}
