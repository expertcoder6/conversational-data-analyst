import type Database from 'better-sqlite3';
import { initializeDatabase } from './client';

export interface SeedCounts {
  branches: number;
  customers: number;
  onboarding_applications: number;
  transactions: number;
  total: number;
}

const BRANCH_SEED = [
  { code: 'BR-001', name: 'Downtown Main', region: 'Central', city: 'New York', createdAt: '2025-01-10T09:00:00Z' },
  { code: 'BR-002', name: 'Midtown Financial', region: 'Central', city: 'New York', createdAt: '2025-01-10T09:00:00Z' },
  { code: 'BR-003', name: 'Harbor East', region: 'East', city: 'Boston', createdAt: '2025-01-12T09:00:00Z' },
  { code: 'BR-004', name: 'Westside Commerce', region: 'West', city: 'Chicago', createdAt: '2025-01-15T09:00:00Z' },
  { code: 'BR-005', name: 'Northgate Retail', region: 'North', city: 'Seattle', createdAt: '2025-01-18T09:00:00Z' },
  { code: 'BR-006', name: 'Airport Business Hub', region: 'South', city: 'Atlanta', createdAt: '2025-01-20T09:00:00Z' },
] as const;

const CUSTOMER_NAMES = [
  'Apex Logistics LLC', 'Sarah Jenkins', 'Beacon Manufacturing', 'Marcus Vance',
  'Crestline Retail Group', 'Elena Rostova', 'Delta Medical Supplies', 'David Chen',
  'Evergreen Foods Co', 'Priya Patel', 'Foundry Tech Labs', 'Lucas Meyer',
  'Granite Construction', 'Amara Okafor', 'Harborview Hospitality', 'Noah Kim',
  'Ironwood Partners', 'Sophia Martinez', 'Jetstream Courier', 'Liam OConnor',
  'Keystone Dental Care', 'Hannah Brooks', 'Lumen Energy Corp', 'Daniel Wright',
  'Metro Apparel Ltd', 'Chloe Dubois', 'Northstar Freight', 'Ethan Alvarez',
  'Oakridge Pharmacy', 'Maya Lin', 'Pinnacle Consulting', 'Oliver Grant',
  'Quantum Robotics Inc', 'Zoe Bennett', 'Riverbend Bakery', 'James Foster',
  'Summit Cloud Systems', 'Nadia Hassan', 'Trident Marine Supply', 'William Park',
] as const;

const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] as const;

const REJECTION_REASONS = [
  'Incomplete KYC documentation',
  'Credit risk threshold exceeded',
  'Unverified business registration',
  'Address mismatch',
] as const;

export function seedDatabase(db: Database.Database): SeedCounts {
  const insertBranch = db.prepare(`
    INSERT OR IGNORE INTO branches (branch_code, branch_name, region, city, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertCustomer = db.prepare(`
    INSERT OR IGNORE INTO customers (customer_code, full_name, segment, branch_id, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertApplication = db.prepare(`
    INSERT OR IGNORE INTO onboarding_applications (
      application_code, customer_id, branch_id, segment, status, rejection_reason, submitted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertTransaction = db.prepare(`
    INSERT OR IGNORE INTO transactions (
      transaction_code, customer_id, branch_id, amount, currency, transaction_type, transacted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const runSeed = db.transaction(() => {
    for (const b of BRANCH_SEED) {
      insertBranch.run(b.code, b.name, b.region, b.city, b.createdAt);
    }

    const branchRows = db.prepare('SELECT id, branch_code FROM branches ORDER BY id').all() as Array<{
      id: number;
      branch_code: string;
    }>;

    // 40 deterministic customers (24 Retail, 16 SME)
    for (let i = 0; i < CUSTOMER_NAMES.length; i++) {
      const code = `CUST-${String(i + 1).padStart(3, '0')}`;
      const name = CUSTOMER_NAMES[i] ?? `Customer ${i + 1}`;
      // Even indices in first 32 -> SME for business names; rest Retail
      const segment = i % 2 === 0 && i < 32 ? 'SME' : 'Retail';
      const branch = branchRows[i % branchRows.length];
      if (!branch) continue;
      insertCustomer.run(code, name, segment, branch.id, '2026-01-15T10:00:00Z');
    }

    const customerRows = db
      .prepare('SELECT id, customer_code, segment, branch_id FROM customers ORDER BY id')
      .all() as Array<{
      id: number;
      customer_code: string;
      segment: 'Retail' | 'SME';
      branch_id: number;
    }>;

    // 96 deterministic onboarding applications across 6 months (16 per month)
    // Branch rejection rates are intentionally varied so branch rankings are clear:
    // BR-004 & BR-006 have higher rejection rates; BR-001 & BR-002 have lower rejection rates.
    let appSeq = 1;
    for (let mIdx = 0; mIdx < MONTHS.length; mIdx++) {
      const month = MONTHS[mIdx] ?? '2026-06';
      for (let slot = 0; slot < 16; slot++) {
        const customer = customerRows[(mIdx * 7 + slot) % customerRows.length];
        if (!customer) continue;
        const branch = branchRows[(slot + mIdx) % branchRows.length];
        if (!branch) continue;

        const day = String(((slot * 2) % 27) + 1).padStart(2, '0');
        const submittedAt = `${month}-${day}T11:30:00Z`;
        const appCode = `APP-${String(appSeq).padStart(4, '0')}`;

        // Deterministic status distribution by branch & slot
        let status: 'Approved' | 'Rejected' | 'Pending' = 'Approved';
        const mod = (appSeq + branch.id * 3) % 10;
        if (branch.branch_code === 'BR-004' && mod < 4) {
          status = 'Rejected';
        } else if (branch.branch_code === 'BR-006' && mod < 3) {
          status = 'Rejected';
        } else if (branch.branch_code === 'BR-003' && mod < 2) {
          status = 'Rejected';
        } else if (mod === 8) {
          status = 'Rejected';
        } else if (mod === 9) {
          status = 'Pending';
        }

        const rejectionReason =
          status === 'Rejected'
            ? (REJECTION_REASONS[(appSeq + branch.id) % REJECTION_REASONS.length] ?? null)
            : null;

        insertApplication.run(
          appCode,
          customer.id,
          branch.id,
          customer.segment,
          status,
          rejectionReason,
          submittedAt,
        );
        appSeq++;
      }
    }

    // 100 deterministic transactions across 6 months
    // First 5 customers get higher transaction values so top-5 ranking is crisp and unambiguous
    for (let t = 1; t <= 100; t++) {
      const customer =
        t <= 30
          ? customerRows[(t - 1) % 5]
          : customerRows[5 + ((t - 31) % (customerRows.length - 5))];
      if (!customer) continue;

      const month = MONTHS[t % MONTHS.length] ?? '2026-06';
      const day = String(((t * 3) % 27) + 1).padStart(2, '0');
      const transactedAt = `${month}-${day}T14:15:00Z`;
      const txCode = `TXN-${String(t).padStart(4, '0')}`;

      const baseAmount =
        customer.id <= 5
          ? 24000 - customer.id * 2200 + (t % 5) * 850
          : 1200 + ((t * 379) % 4800);
      const txType = t % 3 === 0 ? 'Debit' : 'Credit';

      insertTransaction.run(
        txCode,
        customer.id,
        customer.branch_id,
        Number(baseAmount.toFixed(2)),
        'USD',
        txType,
        transactedAt,
      );
    }
  });

  runSeed();

  const branches = (db.prepare('SELECT COUNT(*) AS count FROM branches').get() as { count: number }).count;
  const customers = (db.prepare('SELECT COUNT(*) AS count FROM customers').get() as { count: number }).count;
  const onboarding_applications = (
    db.prepare('SELECT COUNT(*) AS count FROM onboarding_applications').get() as { count: number }
  ).count;
  const transactions = (db.prepare('SELECT COUNT(*) AS count FROM transactions').get() as { count: number })
    .count;

  return {
    branches,
    customers,
    onboarding_applications,
    transactions,
    total: branches + customers + onboarding_applications + transactions,
  };
}

if (require.main === module) {
  const db = initializeDatabase();
  try {
    const counts = seedDatabase(db);
    console.log('Database seeded successfully:', counts);
  } finally {
    db.close();
  }
}

