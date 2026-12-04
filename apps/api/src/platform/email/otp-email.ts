/**
 * The email that carries a sign-in code.
 * Same build rules as invoice-email.ts: table layout, inline styles, every user value escaped.
 * The code is never stored (the outbox keeps no HTML for sensitive messages), so this is built fresh each time.
 */
export interface OtpEmailInput {
  code: string;
  /** Minutes until the code stops working. */
  expiresInMinutes: number;
  /** The name the person gave when signing up, if any. */
  name?: string | null;
}

const ACCENT = '#187a46';
const font = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
const mono = `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] || null;

export function otpEmailSubject() {
  return 'Your E-Invoice sign-in code';
}

export function otpEmailText(o: OtpEmailInput) {
  const hi = firstName(o.name);
  return [
    hi ? `Hello ${hi},` : 'Hello,',
    '',
    `Your E-Invoice sign-in code is ${o.code}. It expires in ${o.expiresInMinutes} minutes.`,
    '',
    'Never share this code with anyone. E-Invoice staff will never ask for it.',
    "If you didn't try to sign in, you can ignore this email. Nobody can get in without the code.",
  ].join('\n');
}

export function otpEmailHtml(o: OtpEmailInput) {
  const hi = firstName(o.name);
  // Digits only, so the code is safe to place in HTML; split in two for easier reading (123 456).
  const digits = o.code.replace(/\D/g, '');
  const shown = digits.length === 6 ? `${digits.slice(0, 3)}&nbsp;${digits.slice(3)}` : esc(o.code);
  const preheader = `Use this code to sign in to E-Invoice. It expires in ${o.expiresInMinutes} minutes.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>Your E-Invoice sign-in code</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f2;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f5f2;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">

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
          <div style="font:600 20px/28px ${font};color:#0b0f17;">${hi ? `Hello ${esc(hi)}, h` : 'H'}ere is your sign-in code</div>
          <div style="margin-top:6px;font:14px/20px ${font};color:#4b5262;">Enter it on the sign-in page to continue.</div>
        </td></tr>

        <!-- Code -->
        <tr><td style="padding:24px 28px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
            <td align="center" style="background:#f0f9f4;border:1px solid #b8e2cb;border-radius:10px;padding:18px 12px;">
              <div style="font:700 34px/40px ${mono};letter-spacing:6px;color:#0b0f17;">${shown}</div>
            </td>
          </tr></table>
        </td></tr>

        <tr><td style="padding:14px 28px 0;">
          <div style="font:14px/20px ${font};color:#4b5262;">This code expires in <strong style="color:#0b0f17;">${o.expiresInMinutes} minutes</strong> and works once.</div>
        </td></tr>

        <!-- Warning -->
        <tr><td style="padding:24px 28px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e8e9ec;">
            <tr><td style="padding-top:16px;font:13px/19px ${font};color:#4b5262;">
              <strong style="color:#0b0f17;">Never share this code.</strong> E-Invoice staff will never ask for it by phone, WhatsApp or email.
            </td></tr>
          </table>
        </td></tr>
      </table>
    </td></tr>

    <!-- Footer -->
    <tr><td style="padding:20px 8px 0;font:12px/18px ${font};color:#6b7280;">
      If you didn't try to sign in, you can ignore this email. Nobody can get into your account without the code.
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;
}
