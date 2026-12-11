import { describe, expect, it } from 'vitest';
import { MAX_RESULT_ROWS, validateSql } from '../src/ai/sqlValidator';

describe('sqlValidator', () => {
  it('allows valid SELECT queries on approved tables and appends LIMIT 100', () => {
    const result = validateSql('SELECT branch_code, branch_name FROM branches');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.tablesUsed).toEqual(['branches']);
      expect(result.normalizedSql).toContain(`LIMIT ${MAX_RESULT_ROWS}`);
    }
  });

  it('preserves parameterized LIMIT ?', () => {
    const result = validateSql('SELECT full_name FROM customers ORDER BY id DESC LIMIT ?');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalizedSql.endsWith('LIMIT ?')).toBe(true);
    }
  });

  it('caps excessive LIMIT values to MAX_RESULT_ROWS (100)', () => {
    const result = validateSql('SELECT id FROM transactions LIMIT 5000');
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.normalizedSql.endsWith(`LIMIT ${MAX_RESULT_ROWS}`)).toBe(true);
    }
  });

  it('rejects DDL and DML statements', () => {
    const destructive = [
      'DROP TABLE branches',
      'DELETE FROM customers WHERE id = 1',
      'INSERT INTO branches (branch_code) VALUES ("X")',
      'UPDATE onboarding_applications SET status = "Approved"',
      'ALTER TABLE transactions ADD COLUMN note TEXT',
      'PRAGMA table_info(branches)',
    ];

    for (const sql of destructive) {
      const result = validateSql(sql);
      expect(result.valid).toBe(false);
    }
  });

  it('rejects stacked SQL statements', () => {
    const result = validateSql('SELECT * FROM branches; DROP TABLE branches');
    expect(result.valid).toBe(false);
  });

  it('rejects SQL comments', () => {
    expect(validateSql('SELECT * FROM branches -- comment').valid).toBe(false);
    expect(validateSql('SELECT * FROM branches /* comment */').valid).toBe(false);
  });

  it('rejects unauthorized tables and system tables', () => {
    expect(validateSql('SELECT * FROM sqlite_master').valid).toBe(false);
    expect(validateSql('SELECT * FROM secret_admin_users').valid).toBe(false);
  });
});

