import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { initializeDatabase, seedDatabase } from '../src/database';

describe('Database initialization and deterministic seeding', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
    tempDirs.length = 0;
  });

  it('creates all 4 tables and seeds deterministic records idempotently', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cda-db-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'test.db');

    const db = initializeDatabase(dbPath);
    try {
      const firstCounts = seedDatabase(db);
      expect(firstCounts.branches).toBe(6);
      expect(firstCounts.customers).toBe(40);
      expect(firstCounts.onboarding_applications).toBe(96);
      expect(firstCounts.transactions).toBe(100);
      expect(firstCounts.total).toBe(242);

      // Rerun seed to verify idempotency
      const secondCounts = seedDatabase(db);
      expect(secondCounts).toEqual(firstCounts);
    } finally {
      db.close();
    }
  });
});

