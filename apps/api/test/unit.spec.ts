import { decrypt, encrypt, uuidv7 } from '../src/common/crypto';
import { buildUbl } from '../src/access-point/ubl';
import { mbsRules } from '../src/access-point/mock-access-point';
import type { ClearanceRequest } from '../src/access-point/access-point';
import { normaliseVat, parseSheet, suggestMapping } from '../src/imports/imports';
import { base32Decode, base32Encode, totpAt, verifyTotp } from '../src/auth/totp';
import { invoiceEmailHtml } from '../src/platform/email/invoice-email';
import { receiptEmailHtml, receiptEmailText, type ReceiptEmailInput } from '../src/platform/email/receipt-email';
import { otpEmailHtml, otpEmailText } from '../src/platform/email/otp-email';
import { PdfService } from '../src/documents/pdf.service';

const base = (): ClearanceRequest => ({
  idempotencyKey: 'k',
  sandbox: false,
  docType: 'invoice',
  number: 'INV-000001',
  issueDate: '2026-01-15',
  dueDate: null,
  seller: { name: 'Seller & Sons <Ltd>', tin: '12345678-0001', tinVerified: true, address: 'Lagos' },
  buyer: { name: 'Buyer', tin: '23456789-0001', address: 'Abuja', kind: 'B2B' },
  original: null,
  lines: [{ description: 'Item', quantity: 2, unitPrice: 500, discount: 0, vatTreatment: 'standard', vatRate: 0.075, net: 1000, vat: 75 }],
  totals: { subtotal: 1000, discountTotal: 0, vatTotal: 75, total: 1075 },
  ublXml: '',
});

describe('crypto', () => {
  it('round-trips AES-256-GCM and detects tampering', () => {
    const c = encrypt('0123456789');
    expect(c.startsWith('v1.')).toBe(true);
    expect(decrypt(c)).toBe('0123456789');
    const parts = c.split('.');
    parts[3] = Buffer.from('tampered').toString('base64url');
    expect(() => decrypt(parts.join('.'))).toThrow();
  });
  it('makes time-ordered UUIDv7s', () => {
    const a = uuidv7();
    const b = uuidv7();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a.slice(0, 13) <= b.slice(0, 13)).toBe(true);
  });
});

describe('UBL builder', () => {
  it('escapes XML and sets the type code', () => {
    const xml = buildUbl(base());
    expect(xml).toContain('<cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>');
    expect(xml).toContain('Seller &amp; Sons &lt;Ltd&gt;');
    expect(xml).toContain('<cbc:PayableAmount currencyID="NGN">1075.00</cbc:PayableAmount>');
    const cn = buildUbl({ ...base(), docType: 'credit_note', original: { irn: 'IRN-1', number: 'INV-1' } });
    expect(cn).toContain('<cbc:InvoiceTypeCode>381</cbc:InvoiceTypeCode>');
    expect(cn).toContain('<cbc:ID>IRN-1</cbc:ID>');
  });
});

describe('MBS rules (mock)', () => {
  it('accepts a valid document', () => expect(mbsRules(base())).toEqual([]));
  it('rejects bad buyer TIN, wrong totals and orphan credit notes', () => {
    const r = base();
    r.buyer!.tin = '123';
    r.totals.total = 1;
    expect(mbsRules(r)).toEqual(expect.arrayContaining(['NRS-E103', 'NRS-E106']));
    expect(mbsRules({ ...base(), docType: 'credit_note' })).toContain('NRS-E108');
  });
});

describe('import parsing', () => {
  it('parses CSV with BOM and maps aliased headers', async () => {
    const buf = Buffer.from('﻿Customer Name,Tax ID,E-mail\nA Ltd,12345678-0001,a@a.ng\n');
    const { headers, rows } = await parseSheet({ buffer: buf } as Express.Multer.File);
    expect(headers).toEqual(['Customer Name', 'Tax ID', 'E-mail']);
    expect(rows).toEqual([['A Ltd', '12345678-0001', 'a@a.ng']]);
    expect(suggestMapping('customers', headers)).toEqual({ name: 'Customer Name', tin: 'Tax ID', email: 'E-mail' });
  });
  it('rejects binary files that are not xlsx', async () => {
    await expect(parseSheet({ buffer: Buffer.from([0, 1, 2, 3, 0]) } as Express.Multer.File)).rejects.toThrow();
  });
  it('normalises VAT wording', () => {
    expect(normaliseVat('7.5%')).toBe('standard');
    expect(normaliseVat('Zero-rated')).toBe('zero');
    expect(normaliseVat('Exempt')).toBe('exempt');
  });
});

describe('TOTP (RFC 6238)', () => {
  const secret = base32Encode(Buffer.from('12345678901234567890'));
  it('matches the RFC test vectors (last 6 digits)', () => {
    expect(secret).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(totpAt(secret, 59_000)).toBe('287082');
    expect(totpAt(secret, 1_111_111_109_000)).toBe('081804');
    expect(totpAt(secret, 2_000_000_000_000)).toBe('279037');
  });
  it('allows one step of clock drift and nothing more', () => {
    const t = 1_700_000_000_000;
    expect(verifyTotp(secret, totpAt(secret, t - 30_000), t)).toBe(true);
    expect(verifyTotp(secret, totpAt(secret, t - 90_000), t)).toBe(false);
    expect(verifyTotp(secret, 'abcdef', t)).toBe(false);
  });
  it('round-trips base32', () => {
    const b = Buffer.from([0, 1, 2, 250, 255]);
    expect(base32Decode(base32Encode(b)).equals(b)).toBe(true);
  });
});

describe('invoice email', () => {
  const email = (over: Partial<Parameters<typeof invoiceEmailHtml>[0]> = {}) =>
    invoiceEmailHtml({
      sellerName: 'Seller & Sons <Ltd>',
      docLabel: 'Invoice',
      number: 'INV-1',
      issueDate: new Date('2026-12-04'),
      irn: 'IRN-1',
      lines: [{ description: '<script>x</script>', quantity: 1, net: 100 }],
      subtotal: 100,
      vatTotal: 7.5,
      discountTotal: 0,
      total: 107.5,
      viewUrl: 'https://example.com/i/t',
      pdfUrl: 'https://example.com/p',
      ...over,
    });

  it('escapes seller and line text', () => {
    const html = email();
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Seller &amp; Sons &lt;Ltd&gt;');
  });

  it('ignores a brand colour that is not a plain hex value', () => {
    expect(email({ brandColor: 'red;background:url(x)' })).not.toContain('url(x)');
    expect(email({ brandColor: '#f5c518' })).toContain('#f5c518');
  });
});

describe('receipt email', () => {
  const input = (over: Partial<ReceiptEmailInput> = {}): ReceiptEmailInput => ({
    legalName: 'Amaka <Distribution> & Co',
    tin: '12345678-0001',
    planName: 'Pro',
    interval: 'monthly',
    amount: 4_000_000,
    listPrice: 4_000_000,
    credit: 0,
    periodStart: new Date('2026-12-04T10:00:00Z'),
    periodEnd: new Date('2027-01-04T10:00:00Z'),
    paidAt: new Date('2026-12-04T10:00:00Z'),
    receiptNumber: 'RCT-202612-4DF53CA3',
    reference: 'einv-abc',
    channel: 'card',
    billingUrl: 'https://example.com/w/1/billing',
    ...over,
  });

  it('escapes the business name and shows the amount, period and receipt number', () => {
    const html = receiptEmailHtml(input());
    expect(html).not.toContain('<Distribution>');
    expect(html).toContain('Amaka &lt;Distribution&gt; &amp; Co');
    expect(html).toContain('RCT-202612-4DF53CA3');
    expect(html).toContain('4 Dec 2026');
    expect(html).toContain('4 Jan 2027');
    expect(html).toContain('https://example.com/w/1/billing');
  });

  it('lists the proration credit only when there is one', () => {
    expect(receiptEmailHtml(input())).not.toContain('Credit for unused days');
    const html = receiptEmailHtml(input({ credit: 500_000, amount: 3_500_000 }));
    expect(html).toContain('Credit for unused days');
    expect(receiptEmailText(input({ credit: 500_000, amount: 3_500_000 }))).toContain('Credit for unused days');
  });

  it('writes plain text with no empty placeholders', () => {
    const text = receiptEmailText(input({ channel: null }));
    expect(text).not.toContain('Payment method');
    expect(text).not.toMatch(/\n\n\n/);
    expect(text).not.toContain('false');
  });
});

describe('sign-in code email', () => {
  it('shows the code split for reading and greets by first name, escaped', () => {
    const html = otpEmailHtml({ code: '123456', expiresInMinutes: 5, name: '<b>Ada</b> Obi' });
    expect(html).toContain('123&nbsp;456');
    expect(html).toContain('Hello &lt;b&gt;Ada&lt;/b&gt;');
    expect(html).not.toContain('<b>Ada');
    expect(html).toContain('5 minutes');
  });

  it('keeps the code out of the preview text and readable in plain text', () => {
    const html = otpEmailHtml({ code: '987654', expiresInMinutes: 5 });
    const preheader = /<div style="display:none[^>]*>([^<]*)<\/div>/.exec(html)![1]!;
    expect(preheader).not.toContain('987');
    expect(otpEmailText({ code: '987654', expiresInMinutes: 5 })).toMatch(/code is 987654\./);
  });
});

describe('invoice PDF bank details', () => {
  const bankNumber = (enc: string | null) => (new PdfService() as unknown as { bankNumber(e: string | null): string | null }).bankNumber(enc);
  it('decrypts a stored bank number', () => {
    expect(bankNumber(encrypt('0123456789'))).toBe('0123456789');
  });
  it('leaves the number off instead of failing when it cannot be decrypted', () => {
    expect(bankNumber('v1.AAAA.BBBB.CCCC')).toBeNull();
    expect(bankNumber(null)).toBeNull();
  });
});
