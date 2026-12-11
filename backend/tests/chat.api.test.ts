import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { ensureDatabaseReady } from '../src/database';

describe('Banking Analytics API', () => {
  let tempDir: string;
  let dbPath: string;
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cda-api-test-'));
    dbPath = path.join(tempDir, 'api-test.db');
    ensureDatabaseReady(dbPath);
    app = createApp({ dbPath });
  });

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('GET /api/schema returns dataset metadata and sample questions', async () => {
    const res = await request(app).get('/api/schema');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.tables).toHaveLength(4);
    expect(res.body.data.sampleQuestions).toHaveLength(4);
  });

  it('answers assessment Q1: monthly onboarding applications by customer segment', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'Show monthly onboarding applications by customer segment.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.chart.type).toBe('line');
    expect(res.body.data.chart.xKey).toBe('month');
    expect(res.body.data.table.rows).toHaveLength(6);
    expect(res.body.data.metadata.tablesUsed).toEqual(['onboarding_applications']);
    expect(res.body.data.kpis.length).toBeGreaterThan(0);
  });

  it('answers assessment Q2: branches with highest rejection rate', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'Which branches have the highest rejection rate?' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.chart.type).toBe('bar');
    expect(res.body.data.table.rows).toHaveLength(6);
    const rates = res.body.data.table.rows.map((r: { rejection_rate_pct: number }) => r.rejection_rate_pct);
    expect(rates[0]).toBeGreaterThanOrEqual(rates[1]);
  });

  it('answers assessment Q3: compare retail and SME onboarding volumes', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'Compare retail and SME onboarding volumes.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.chart.type).toBe('bar');
    expect(res.body.data.table.rows).toHaveLength(2);
    const segments = res.body.data.table.rows.map((r: { segment: string }) => r.segment);
    expect(segments).toContain('Retail');
    expect(segments).toContain('SME');
  });

  it('answers assessment Q4: top five customers by transaction value', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'Show the top five customers by transaction value.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.chart.type).toBe('bar');
    expect(res.body.data.table.rows).toHaveLength(5);
    const values = res.body.data.table.rows.map(
      (r: { total_transaction_value: number }) => r.total_transaction_value,
    );
    expect(values[0]).toBeGreaterThanOrEqual(values[1]);
  });

  it('supports numeric top-N variation cleanly', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'Show top 3 customers by transaction value' });

    expect(res.status).toBe(200);
    expect(res.body.data.table.rows).toHaveLength(3);
  });

  it('handles unsupported questions gracefully without inventing results', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'What is the weather in London tomorrow?' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNSUPPORTED_QUESTION');
  });

  it('validates empty, short, and oversized inputs with Zod', async () => {
    const emptyRes = await request(app).post('/api/chat').send({ question: '   ' });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');

    const oversizedRes = await request(app)
      .post('/api/chat')
      .send({ question: 'a'.repeat(501) });
    expect(oversizedRes.status).toBe(400);
    expect(oversizedRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks SQL injection attempts in user questions', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ question: 'Show branches; DROP TABLE branches;--' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNSAFE_INPUT');

    // Confirm branches table is still intact
    const schemaRes = await request(app).get('/api/schema');
    expect(schemaRes.status).toBe(200);
    const branchesTable = schemaRes.body.data.tables.find(
      (t: { name: string }) => t.name === 'branches',
    );
    expect(branchesTable.rowCount).toBe(6);
  });
});

