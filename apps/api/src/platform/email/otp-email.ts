import { FONT, eInvoiceHeader, esc, p, page } from './layout';

/**
 * The email that carries a sign-in code.
 * The code is never stored (the outbox keeps no HTML for sensitive messages), so this is built fresh each time.
 * The code stays out of the subject and preview line, so it doesn't show on a locked phone.
 */
export interface OtpEmailInput {
  code: string;
  /** Minutes until the code stops working. */
  expiresInMinutes: number;
  /** The name the person gave when signing up, if any. */
  name?: string | null;
}

const firstName = (name?: string | null) => name?.trim().split(/\s+/)[0] || null;

export function otpEmailSubject() {
  return 'Your E-Invoice sign-in code';
}

export function otpEmailText(o: OtpEmailInput) {
  const hi = firstName(o.name);
  return [
    hi ? `Hi ${hi},` : 'Hi,',
    '',
    `Your E-Invoice sign-in code is ${o.code}. It expires in ${o.expiresInMinutes} minutes and can only be used once.`,
    '',
    "If you didn't try to sign in, you can ignore this email. Don't share this code with anyone. We'll never ask you for it.",
  ].join('\n');
}

export function otpEmailHtml(o: OtpEmailInput) {
  const hi = firstName(o.name);
  // Digits only, so the code is safe to place in HTML; split in two for easier reading (123 456).
  const digits = o.code.replace(/\D/g, '');
  const shown = digits.length === 6 ? `${digits.slice(0, 3)}&nbsp;${digits.slice(3)}` : esc(o.code);

  const body = [
    p(hi ? `Hi ${esc(hi)},` : 'Hi,'),
    p('Here is your code to sign in to E-Invoice:'),
    `<div style="margin:0 0 20px;font:600 30px/38px ${FONT};letter-spacing:3px;color:#1f2328;">${shown}</div>`,
    p(`It expires in ${o.expiresInMinutes} minutes and can only be used once.`),
  ].join('');

  return page({
    title: 'Your E-Invoice sign-in code',
    preheader: `Use this code to sign in to E-Invoice. It expires in ${o.expiresInMinutes} minutes.`,
    header: eInvoiceHeader,
    body,
    footer: "If you didn't try to sign in, you can ignore this email. Don't share this code with anyone. We'll never ask you for it.",
  });
}
