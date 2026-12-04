/**
 * NRS / MBS rules and plain-language error catalogue (E3-2, E3-5, NFR-15).
 * Users never see a raw code; they see `message` beside `field`.
 */
/**
 * Two formats are valid: the 13-digit Tax ID issued by NRS and the Joint Revenue Board since
 * 1 January 2026, and the older FIRS TIN (8 digits, a dash, 4 digits) that many businesses still hold.
 */
export const TIN_PATTERN = /^(\d{13}|\d{8}-\d{4})$/;
export const TIN_HINT = 'Enter your 13-digit Tax ID, or an older TIN such as 12345678-0001.';

/**
 * One stored form per Tax ID, so lookups and duplicate checks match however it was typed:
 * spaces and dashes are dropped from a 13-digit Tax ID, and an older TIN typed without its dash
 * at all (12 digits) gets it back. Anything else is returned trimmed, to be rejected by TIN_PATTERN.
 */
export function normaliseTin(tin: string | null | undefined): string {
  const s = (tin ?? '').trim().replace(/\s+/g, '');
  const digits = s.replace(/-/g, '');
  if (/^\d{13}$/.test(digits)) return digits;
  // Only when typed with no dash at all: a dash in the wrong place is a typo to show, not to fix.
  if (/^\d{12}$/.test(s)) return `${s.slice(0, 8)}-${s.slice(8)}`;
  return s;
}
export const isValidTin = (tin: string | null | undefined) => TIN_PATTERN.test(normaliseTin(tin));
/** `tax_id` for the 13-digit format, `tin` for the older one, or null when invalid. */
export const tinFormat = (tin: string | null | undefined): 'tax_id' | 'tin' | null => {
  const t = normaliseTin(tin);
  return /^\d{13}$/.test(t) ? 'tax_id' : /^\d{8}-\d{4}$/.test(t) ? 'tin' : null;
};

export interface PlainError {
  code: string;
  field: string | null;
  message: string;
}

export const NRS_ERRORS: Record<string, Omit<PlainError, 'code'>> = {
  'NRS-E101': { field: 'seller.tin', message: 'Your business Tax ID is missing or not verified. Verify it in Settings.' },
  'NRS-E102': { field: 'customerId', message: 'Choose a customer for this invoice.' },
  'NRS-E103': { field: 'customer.tin', message: "The customer's Tax ID is missing or in the wrong format. B2B and B2G invoices need it." },
  'NRS-E104': { field: 'lines', message: 'Add at least one line item.' },
  'NRS-E105': { field: 'lines.vatTreatment', message: 'Each line needs a VAT treatment: standard, zero-rated or exempt.' },
  'NRS-E106': { field: 'totals', message: "The totals don't add up. Save the invoice again to recalculate them." },
  'NRS-E107': { field: 'issueDate', message: 'The issue date cannot be in the future.' },
  'NRS-E108': { field: 'originalInvoiceId', message: 'A credit or debit note must point to a cleared invoice.' },
  'NRS-E109': { field: 'lines.quantity', message: 'Quantities and prices must be more than zero.' },
  'NRS-E110': { field: 'lines', message: 'This credit note is larger than what is left on the original invoice.' },
  'NRS-E111': { field: 'lines.description', message: 'Every line needs a description.' },
  'NRS-E112': { field: 'seller.mbs', message: 'Your business is not connected to the tax authority yet. Finish setup in Settings → MBS connection.' },
  'NRS-E113': { field: 'receiptNo', message: 'Two sales on the same day have the same receipt number.' },
  'NRS-E201': { field: null, message: 'The tax authority rejected the digital signature. Contact support.' },
  'NRS-E999': { field: null, message: "The tax authority couldn't process this invoice. Try again; if it keeps failing, contact support." },
};

export function explainNrsError(code: string): PlainError {
  const known = NRS_ERRORS[code] ?? NRS_ERRORS['NRS-E999']!;
  return { code, ...known };
}

/** E1-5: taxpayer band and e-invoicing go-live date from declared annual turnover (Naira). */
export function taxBand(turnover: number | null | undefined): { band: string; goLive: string } | null {
  if (turnover === null || turnover === undefined || Number.isNaN(Number(turnover))) return null;
  const t = Number(turnover);
  if (t < 1_000_000_000) return { band: 'Small (under ₦1bn)', goLive: '2027-07-01' };
  if (t <= 5_000_000_000) return { band: 'Medium (₦1bn–₦5bn)', goLive: '2027-01-01' };
  return { band: 'Large (over ₦5bn)', goLive: '2025-11-01' };
}
