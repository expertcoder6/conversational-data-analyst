import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { env } from '../config/env';

export function resolveDbPath(customPath?: string): string {
  const target = customPath ?? env.DATABASE_PATH;
  return path.isAbsolute(target) ? target : path.resolve(process.cwd(), target);
}

function loadSchemaSql(): string {
  const candidates = [
    path.resolve(__dirname, 'schema.sql'),
    path.resolve(process.cwd(), 'src/database/schema.sql'),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }

  throw new Error('Database schema.sql file not found');
}

export function initializeDatabase(customPath?: string): Database.Database {
  const dbPath = resolveDbPath(customPath);
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('foreign_keys = ON');
  const schemaSql = loadSchemaSql();
  db.exec(schemaSql);
  return db;
}

export function openReadOnlyDatabase(customPath?: string): Database.Database {
  const dbPath = resolveDbPath(customPath);
  const db = new Database(dbPath, { readonly: true, fileMustExist: true });
  db.pragma('query_only = ON');
  return db;
}

