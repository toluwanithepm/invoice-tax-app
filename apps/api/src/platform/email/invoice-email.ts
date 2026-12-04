import { formatNaira } from '@einv/shared';
import { FONT, button, day, esc, muted, p, page, rows } from './layout';

/**
 * The email a customer gets when a seller shares a cleared invoice.
 * Written to read like a note from the seller, not a notification. Every user value is escaped.
 */
export interface InvoiceEmailInput {
  sellerName: string;
  sellerEmail?: string | null;
  /** e.g. "Invoice", "Credit note" */
  docLabel: string;
  number: string;
  buyerName?: string | null;
  issueDate: Date;
  dueDate?: Date | null;
  irn: string | null;
  lines: { description: string; quantity: number; net: number }[];
  subtotal: number;
  vatTotal: number;
  discountTotal: number;
  total: number;
  viewUrl: string;
  pdfUrl: string;
  logoUrl?: string | null;
  brandColor?: string | null;
}

const DEFAULT_ACCENT = '#1f2328';
const MAX_LINES = 4;

/** Accept only #rrggbb so a stored colour can never break out of a style attribute. */
function accentOf(c?: string | null) {
  return c && /^#[0-9a-f]{6}$/i.test(c) ? c : DEFAULT_ACCENT;
}

/** White text on dark accents, near-black on light ones. */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return lum > 0.45 ? '#1f2328' : '#ffffff';
}

const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] || null;

export function invoiceEmailText(i: InvoiceEmailInput) {
  const doc = i.docLabel.toLowerCase();
  const hi = firstName(i.buyerName);
  return [
    hi ? `Hi ${hi},` : 'Hi,',
    '',
    `${i.sellerName} has sent you ${doc} ${i.number} for ${formatNaira(i.total)}.${i.dueDate ? ` It's due on ${day(i.dueDate)}.` : ''}`,
    '',
    `View it here: ${i.viewUrl}`,
    `Download the PDF: ${i.pdfUrl}`,
    '',
    ...(i.irn ? [`This ${doc} has been approved by the Nigeria Revenue Service. IRN: ${i.irn}`, ''] : []),
    i.sellerEmail ? `Questions? Reply to ${i.sellerName} at ${i.sellerEmail}.` : `Questions? Contact ${i.sellerName} directly.`,
    '',
    `Sent by ${i.sellerName} with E-Invoice.`,
  ].join('\n');
}

export function invoiceEmailHtml(i: InvoiceEmailInput) {
  const accent = accentOf(i.brandColor);
  const seller = esc(i.sellerName);
  const doc = esc(i.docLabel.toLowerCase());
  const hi = firstName(i.buyerName);
  const shown = i.lines.slice(0, MAX_LINES);
  const more = i.lines.length - shown.length;

  const header = i.logoUrl
    ? `<img src="${esc(i.logoUrl)}" alt="${seller}" height="36" style="display:block;height:36px;max-width:180px;border:0;outline:none;" />`
    : `<div style="font:600 16px/24px ${FONT};color:#1f2328;">${seller}</div>`;

  const items = shown.map(
    (l) => [`${esc(l.description)}${l.quantity !== 1 ? ` ${muted(`× ${l.quantity}`)}` : ''}`, formatNaira(l.net)] as const,
  );

  const body = [
    p(hi ? `Hi ${esc(hi)},` : 'Hi,'),
    p(
      `${seller} has sent you ${doc} <strong>${esc(i.number)}</strong> for <strong>${formatNaira(i.total)}</strong>.` +
        (i.dueDate ? ` It's due on ${day(i.dueDate)}.` : ''),
    ),
    button(i.viewUrl, `View ${i.docLabel.toLowerCase()}`, accent, textOn(accent)),
    rows([
      ...items,
      more > 0 && ([muted(`and ${more} more item${more === 1 ? '' : 's'}`), ''] as const),
      ['Subtotal', formatNaira(i.subtotal)],
      i.discountTotal > 0 && (['Discount', `&minus;${formatNaira(i.discountTotal)}`] as const),
      ['VAT', formatNaira(i.vatTotal)],
      ['Total', formatNaira(i.total), true],
    ]),
    p(`You can also <a href="${esc(i.pdfUrl)}" style="color:#1f2328;">download the PDF</a>.`),
  ].join('');

  const footer = [
    i.irn
      ? `This ${doc} has been approved by the Nigeria Revenue Service. Its IRN is ${esc(i.irn)}, and the QR code on the PDF can be scanned to check it.<br /><br />`
      : '',
    i.sellerEmail
      ? `Questions about this ${doc}? Email ${seller} at <a href="mailto:${esc(i.sellerEmail)}" style="color:#656d76;">${esc(i.sellerEmail)}</a>.<br />`
      : '',
    `Sent by ${seller} with E-Invoice.`,
  ].join('');

  return page({
    title: `${i.docLabel} ${i.number}`,
    preheader: `${i.docLabel} ${i.number} from ${i.sellerName} for ${formatNaira(i.total)}${i.dueDate ? `, due ${day(i.dueDate)}` : ''}.`,
    header,
    body,
    footer,
  });
}
