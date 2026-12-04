import type { NestExpressApplication } from '@nestjs/platform-express';
import { randomInt } from 'node:crypto';
import { Client, createTestApp, today } from './helpers';

const d = process.env.TEST_DATABASE_URL ? describe : describe.skip;
const randomTaxId = () => `${randomInt(1, 9)}${String(randomInt(0, 1e9)).padStart(9, '0')}${String(randomInt(0, 1000)).padStart(3, '0')}`;

d('13-digit Tax IDs (e2e)', () => {
  let app: NestExpressApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app?.close();
  });

  it('onboards a business with a 13-digit Tax ID, however it is typed, and clears an invoice', async () => {
    const c = new Client(app);
    await c.signUp();
    const ws = await c.post('/v1/workspaces', { legalName: 'Ibadan Fresh Foods Ltd', tin: '1234 5678 90123', turnover: 600_000_000 });
    expect(ws.status).toBe(201);
    expect(ws.body).toMatchObject({ tin: '1234567890123', tinVerified: true, registryName: 'Ibadan Fresh Foods Ltd', nameMismatch: false });

    const id = ws.body.id as string;
    await c.post(`/v1/workspaces/${id}/mbs/connect`);
    await c.post(`/v1/workspaces/${id}/mbs/test`);
    expect((await c.post(`/v1/workspaces/${id}/mbs/go-live`)).body.mbsStatus).toBe('live');

    // Customers with either format; the new format is checked against the registry too.
    const lookup = await c.get(`/v1/workspaces/${id}/tin-lookup/2345678901234`);
    expect(lookup.body).toMatchObject({ found: true, legalName: 'Port Harcourt Marine Services Ltd' });
    const newer = await c.post(`/v1/workspaces/${id}/customers`, { name: 'PH Marine Ltd', kind: 'B2B', tin: randomTaxId() });
    expect(newer.status).toBe(201);
    const older = await c.post(`/v1/workspaces/${id}/customers`, { name: 'Kano Agro Ltd', kind: 'B2B', tin: '456789010001' });
    expect(older.status).toBe(201);
    expect(older.body.tin).toBe('45678901-0001');
    const bad = await c.post(`/v1/workspaces/${id}/customers`, { name: 'Typo Ltd', kind: 'B2B', tin: '1234567-00001' });
    expect(bad.status).toBe(400);

    const inv = await c.post(`/v1/workspaces/${id}/invoices`, {
      customerId: newer.body.id,
      issueDate: today(),
      lines: [{ description: 'Yams', quantity: 2, unitPrice: 5000, discount: 0, vatTreatment: 'standard' }],
    });
    expect((await c.post(`/v1/workspaces/${id}/invoices/${inv.body.id}/submit`)).body.status).toBe('cleared');
  });
});
