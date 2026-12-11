import type { AllowedTableName } from '../types/analyst';
import { ALLOWED_TABLES } from './schemaCatalog';

export const MAX_RESULT_ROWS = 100;

const FORBIDDEN_KEYWORDS = [
  'INSERT',
  'UPDATE',
  'DELETE',
  'DROP',
  'ALTER',
  'CREATE',
  'REPLACE',
  'TRUNCATE',
  'ATTACH',
  'DETACH',
  'PRAGMA',
  'VACUUM',
  'REINDEX',
  'EXEC',
  'EXECUTE',
  'GRANT',
  'REVOKE',
] as const;

export type SqlValidationResult =
  | { valid: true; normalizedSql: string; tablesUsed: AllowedTableName[] }
  | { valid: false; reason: string };

export function validateSql(rawSql: string): SqlValidationResult {
  if (!rawSql || typeof rawSql !== 'string') {
    return { valid: false, reason: 'SQL query must be a non-empty string' };
  }

  // Block SQL comments which can hide malicious statements
  if (/--|\/\*/.test(rawSql)) {
    return { valid: false, reason: 'SQL comments are not permitted' };
  }

  const trimmed = rawSql.trim().replace(/;+\s*$/, '');
  if (!trimmed) {
    return { valid: false, reason: 'SQL query is empty' };
  }

  // Block stacked statements (any remaining semicolon)
  if (trimmed.includes(';')) {
    return { valid: false, reason: 'Multiple or stacked SQL statements are not permitted' };
  }

  if (!/^(SELECT|WITH)\b/i.test(trimmed)) {
    return { valid: false, reason: 'Only read-only SELECT queries are permitted' };
  }

  for (const keyword of FORBIDDEN_KEYWORDS) {
    const pattern = new RegExp(`\\b${keyword}\\b`, 'i');
    if (pattern.test(trimmed)) {
      return { valid: false, reason: `Disallowed SQL keyword detected: ${keyword}` };
    }
  }

  // Block SQLite system tables
  if (/\bsqlite_master\b|\bsqlite_schema\b|\bsqlite_temp_master\b/i.test(trimmed)) {
    return { valid: false, reason: 'Access to internal SQLite system tables is not permitted' };
  }

  // Extract referenced table names after FROM / JOIN
  const tableRefs: string[] = [];
  const tableRegex = /\b(?:FROM|JOIN)\s+([a-zA-Z_][a-zA-Z0-9_]*)/gi;
  let match: RegExpExecArray | null;
  while ((match = tableRegex.exec(trimmed)) !== null) {
    if (match[1]) {
      tableRefs.push(match[1].toLowerCase());
    }
  }

  if (tableRefs.length === 0) {
    return { valid: false, reason: 'Query must reference at least one approved table' };
  }

  const tablesUsed: AllowedTableName[] = [];
  for (const table of tableRefs) {
    if (!ALLOWED_TABLES.has(table as AllowedTableName)) {
      return { valid: false, reason: `Unauthorized table reference: ${table}` };
    }
    if (!tablesUsed.includes(table as AllowedTableName)) {
      tablesUsed.push(table as AllowedTableName);
    }
  }

  // Enforce LIMIT <= MAX_RESULT_ROWS (supports numeric LIMIT or parameterized LIMIT ?)
  let normalizedSql = trimmed;
  if (/\bLIMIT\s+\?\s*$/i.test(trimmed)) {
    normalizedSql = trimmed;
  } else {
    const limitMatch = /\bLIMIT\s+(\d+)\s*$/i.exec(trimmed);
    if (limitMatch && limitMatch[1]) {
      const requestedLimit = Number.parseInt(limitMatch[1], 10);
      if (Number.isNaN(requestedLimit) || requestedLimit <= 0 || requestedLimit > MAX_RESULT_ROWS) {
        normalizedSql = trimmed.replace(/\bLIMIT\s+\d+\s*$/i, `LIMIT ${MAX_RESULT_ROWS}`);
      }
    } else {
      normalizedSql = `${trimmed} LIMIT ${MAX_RESULT_ROWS}`;
    }
  }

  return {
    valid: true,
    normalizedSql,
    tablesUsed,
  };
}
