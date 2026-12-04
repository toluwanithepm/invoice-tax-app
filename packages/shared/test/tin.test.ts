import { describe, expect, it } from 'vitest';
import { customerSchema, isValidTin, normaliseTin, tinFormat, workspaceCreateSchema } from '../src';

describe('Tax ID formats', () => {
  it('accepts the 13-digit Tax ID (2026) and the older TIN', () => {
    expect(isValidTin('1234567890123')).toBe(true);
    expect(isValidTin('12345678-0001')).toBe(true);
    expect(tinFormat('1234567890123')).toBe('tax_id');
    expect(tinFormat('12345678-0001')).toBe('tin');
  });

  it('stores one form however it was typed', () => {
    expect(normaliseTin(' 1234 5678 90123 ')).toBe('1234567890123');
    expect(normaliseTin('1234-5678-90123')).toBe('1234567890123');
    expect(normaliseTin('123456780001')).toBe('12345678-0001'); // older TIN without its dash
    expect(normaliseTin('12345678 - 0001')).toBe('12345678-0001');
  });

  it('rejects anything else', () => {
    for (const bad of ['', '123', '12345678901234', '1234567-00001', '12345678-001', 'ABCDEFGHIJKLM', '1234567890123x']) {
      expect(isValidTin(bad)).toBe(false);
    }
    expect(tinFormat('12345678901234')).toBeNull();
  });

  it('is used by the business and customer forms', () => {
    const ws = workspaceCreateSchema.safeParse({ legalName: 'New Co Ltd', tin: '1234 5678 90123' });
    expect(ws.success && ws.data.tin).toBe('1234567890123');
    const c = customerSchema.safeParse({ name: 'Buyer Ltd', kind: 'B2B', tin: '12345678-0001' });
    expect(c.success && c.data.tin).toBe('12345678-0001');
    const bad = customerSchema.safeParse({ name: 'Buyer Ltd', kind: 'B2B', tin: '12345' });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.message).toContain('13-digit Tax ID');
  });
});
