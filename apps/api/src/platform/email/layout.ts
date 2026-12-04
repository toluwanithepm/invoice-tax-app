/**
 * Shared building blocks for every HTML email. Plain on purpose: white page, normal-sized text,
 * one button, a simple details table. Table layout and inline styles only, so Gmail, Outlook and
 * phone mail apps render it the same. Callers escape their own values with `esc`.
 */

export const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const TEXT = '#1f2328';
const MUTED = '#656d76';
const RULE = '#e5e7eb';

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export const day = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos' });

/** A paragraph of body text. `html` must already be escaped. */
export const p = (html: string, style = '') => `<p style="margin:0 0 16px;font:15px/24px ${FONT};color:${TEXT};${style}">${html}</p>`;

export const muted = (html: string) => `<span style="color:${MUTED};">${html}</span>`;

export function button(href: string, label: string, bg = '#1f2328', fg = '#ffffff') {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr>
    <td style="border-radius:6px;background:${bg};">
      <a href="${esc(href)}" style="display:inline-block;padding:11px 20px;font:600 14px/20px ${FONT};color:${fg};text-decoration:none;border-radius:6px;">${esc(label)}</a>
    </td>
  </tr></table>`;
}

/** Label / value rows with a hairline between them. Values must already be escaped. */
export function rows(items: (readonly [label: string, value: string, strong?: boolean] | false | null | undefined)[]) {
  const shown = items.filter((r): r is readonly [string, string, boolean?] => !!r);
  const tr = shown
    .map(([label, value, strong], i) => {
      const border = i === shown.length - 1 ? '' : `border-bottom:1px solid ${RULE};`;
      const weight = strong ? '600' : '400';
      return `<tr>
        <td valign="top" style="padding:10px 16px 10px 0;${border}font:${weight} 14px/20px ${FONT};color:${strong ? TEXT : MUTED};">${label}</td>
        <td valign="top" align="right" style="padding:10px 0;${border}font:${weight} 14px/20px ${FONT};color:${TEXT};word-break:break-word;">${value}</td>
      </tr>`;
    })
    .join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;border-top:1px solid ${RULE};border-bottom:1px solid ${RULE};">${tr}</table>`;
}

/**
 * The whole email. `header` is the sender's name or logo, `body` the content, `footer` small print.
 * The preheader is the grey preview line inboxes show next to the subject.
 */
export function page(o: { title: string; preheader: string; header: string; body: string; footer: string }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>${esc(o.title)}</title>
</head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(o.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;">
<tr><td align="center" style="padding:40px 20px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td style="padding:0 0 28px;">${o.header}</td></tr>
    <tr><td>${o.body}</td></tr>
    <tr><td style="padding:24px 0 0;border-top:1px solid ${RULE};font:13px/20px ${FONT};color:${MUTED};">${o.footer}</td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

/** Sender line for emails from E-Invoice itself: just the name, no badge. */
export const eInvoiceHeader = `<div style="font:600 16px/24px ${FONT};color:${TEXT};">E-Invoice</div>`;
