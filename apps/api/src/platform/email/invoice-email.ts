import { formatNaira } from '@einv/shared';

/**
 * The email a customer gets when a seller shares a cleared invoice.
 * Table layout and inline styles only, so it renders the same in Gmail, Outlook and phone mail apps.
 * Every value that comes from a user is escaped.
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

const DEFAULT_ACCENT = '#187a46';
const MAX_LINES = 4;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });

/** Accept only #rrggbb so a stored colour can never break out of a style attribute. */
function accentOf(c?: string | null) {
  return c && /^#[0-9a-f]{6}$/i.test(c) ? c : DEFAULT_ACCENT;
}

/** White text on dark accents, near-black on light ones. */
function textOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return lum > 0.45 ? '#0b0f17' : '#ffffff';
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter((p) => /^[A-Za-z0-9]/.test(p));
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase() || '•';
}

function dueLine(due: Date | null | undefined, issued: Date) {
  if (!due) return `Issued ${day(issued)}`;
  return `Due ${day(due)}`;
}

export function invoiceEmailText(i: InvoiceEmailInput) {
  return [
    `Hello${i.buyerName ? ` ${i.buyerName}` : ''},`,
    '',
    `${i.sellerName} has sent you ${i.docLabel.toLowerCase()} ${i.number} for ${formatNaira(i.total)}.`,
    i.dueDate ? `It is due on ${day(i.dueDate)}.` : `It was issued on ${day(i.issueDate)}.`,
    '',
    `View it online: ${i.viewUrl}`,
    `Download the PDF: ${i.pdfUrl}`,
    '',
    i.irn ? `This invoice has been approved by the Nigeria Revenue Service (IRN ${i.irn}).` : '',
    '',
    i.sellerEmail ? `Questions? Email ${i.sellerName} at ${i.sellerEmail}.` : '',
    `Sent by ${i.sellerName} using E-Invoice.`,
  ]
    .filter((l, n, a) => !(l === '' && a[n - 1] === ''))
    .join('\n');
}

export function invoiceEmailHtml(i: InvoiceEmailInput) {
  const accent = accentOf(i.brandColor);
  const onAccent = textOn(accent);
  const seller = esc(i.sellerName);
  const shown = i.lines.slice(0, MAX_LINES);
  const more = i.lines.length - shown.length;
  const font = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
  const mono = `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

  const avatar = i.logoUrl
    ? `<img src="${esc(i.logoUrl)}" alt="${seller}" height="40" style="display:block;height:40px;max-width:160px;border:0;outline:none;" />`
    : `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
         <td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border-radius:20px;background:${accent};color:${onAccent};font:600 15px ${font};">${esc(initials(i.sellerName))}</td>
       </tr></table>`;

  const lineRows = shown
    .map(
      (l) => `<tr>
        <td style="padding:6px 0;font:14px/20px ${font};color:#4b5262;">${esc(l.description)}${l.quantity !== 1 ? ` <span style="color:#6b7280;">× ${l.quantity}</span>` : ''}</td>
        <td align="right" style="padding:6px 0;font:14px/20px ${font};color:#4b5262;white-space:nowrap;">${formatNaira(l.net)}</td>
      </tr>`,
    )
    .join('');

  const totalRow = (label: string, value: string, strong = false) => `<tr>
      <td style="padding:${strong ? '10px 0 0' : '4px 0'};font:${strong ? '600 15px' : '14px'}/20px ${font};color:${strong ? '#0b0f17' : '#6b7280'};">${label}</td>
      <td align="right" style="padding:${strong ? '10px 0 0' : '4px 0'};font:${strong ? '600 15px' : '14px'}/20px ${font};color:${strong ? '#0b0f17' : '#6b7280'};white-space:nowrap;">${value}</td>
    </tr>`;

  const preheader = `${i.docLabel} ${i.number} from ${i.sellerName} for ${formatNaira(i.total)}. ${dueLine(i.dueDate, i.issueDate)}.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>${esc(i.docLabel)} ${esc(i.number)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f5f2;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">

    <!-- Seller -->
    <tr><td style="padding:0 4px 20px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="middle">${avatar}</td>
        ${i.logoUrl ? '' : `<td valign="middle" style="padding-left:12px;font:600 16px/22px ${font};color:#0b0f17;">${seller}</td>`}
      </tr></table>
    </td></tr>

    <!-- Card -->
    <tr><td style="background:#ffffff;border:1px solid #e8e9ec;border-radius:12px;overflow:hidden;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td height="4" style="height:4px;line-height:4px;font-size:0;background:${accent};">&nbsp;</td></tr>

        <tr><td style="padding:28px 28px 8px;">
          <p style="margin:0;font:14px/20px ${font};color:#4b5262;">
            ${i.buyerName ? `Hello ${esc(i.buyerName)}, h` : 'H'}ere is your ${esc(i.docLabel.toLowerCase())} from ${seller}.
          </p>
        </td></tr>

        <tr><td style="padding:12px 28px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td valign="bottom">
              <div style="font:13px/18px ${mono};color:#6b7280;">${esc(i.docLabel)} ${esc(i.number)}</div>
              <div style="margin-top:4px;font:700 32px/38px ${font};color:#0b0f17;letter-spacing:-0.5px;">${formatNaira(i.total)}</div>
              <div style="margin-top:4px;font:14px/20px ${font};color:#4b5262;">${dueLine(i.dueDate, i.issueDate)}</div>
            </td>
          </tr></table>
        </td></tr>

        ${
          i.irn
            ? `<tr><td style="padding:16px 28px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="background:#f0f9f4;border:1px solid #b8e2cb;border-radius:999px;padding:4px 12px 4px 10px;font:600 12px/18px ${font};color:#13643a;">&#10003;&nbsp; Approved by NRS</td>
          </tr></table>
        </td></tr>`
            : ''
        }

        <!-- Buttons -->
        <tr><td style="padding:24px 28px 4px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="border-radius:8px;background:${accent};">
              <a href="${esc(i.viewUrl)}" style="display:inline-block;padding:12px 22px;font:600 15px/20px ${font};color:${onAccent};text-decoration:none;border-radius:8px;">View ${esc(i.docLabel.toLowerCase())}</a>
            </td>
            <td style="padding-left:16px;">
              <a href="${esc(i.pdfUrl)}" style="font:600 14px/20px ${font};color:${onAccent === '#ffffff' ? accent : '#13643a'};text-decoration:none;">Download PDF</a>
            </td>
          </tr></table>
        </td></tr>

        <!-- Summary -->
        <tr><td style="padding:24px 28px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e8e9ec;">
            <tr><td colspan="2" style="padding-top:16px;"></td></tr>
            ${lineRows}
            ${more > 0 ? `<tr><td colspan="2" style="padding:4px 0;font:13px/18px ${font};color:#6b7280;">and ${more} more item${more === 1 ? '' : 's'}</td></tr>` : ''}
            <tr><td colspan="2" style="padding-top:8px;border-bottom:1px dashed #d5d8de;"></td></tr>
            <tr><td colspan="2" style="padding-top:6px;"></td></tr>
            ${totalRow('Subtotal', formatNaira(i.subtotal))}
            ${i.discountTotal > 0 ? totalRow('Discount', `−${formatNaira(i.discountTotal)}`) : ''}
            ${totalRow('VAT', formatNaira(i.vatTotal))}
            ${totalRow('Total', formatNaira(i.total), true)}
          </table>
        </td></tr>
      </table>
    </td></tr>

    <!-- Footer -->
    <tr><td style="padding:20px 8px 0;font:12px/18px ${font};color:#6b7280;">
      ${
        i.irn
          ? `This ${esc(i.docLabel.toLowerCase())} was approved by the Nigeria Revenue Service. Its IRN is <span style="font-family:${mono};color:#4b5262;">${esc(i.irn)}</span>, and the QR code on the PDF lets anyone check it is genuine.<br /><br />`
          : ''
      }
      ${i.sellerEmail ? `Questions about this ${esc(i.docLabel.toLowerCase())}? Email ${seller} at <a href="mailto:${esc(i.sellerEmail)}" style="color:#4b5262;">${esc(i.sellerEmail)}</a>.<br />` : ''}
      Sent by ${seller} using E-Invoice.
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;
}
