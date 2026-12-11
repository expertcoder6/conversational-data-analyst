import { initializeDatabase, openReadOnlyDatabase, resolveDbPath } from './client';
import { seedDatabase, type SeedCounts } from './seed';

export function ensureDatabaseReady(customPath?: string): SeedCounts {
  const db = initializeDatabase(customPath);
  try {
    return seedDatabase(db);
  } finally {
    db.close();
  }
}

export { initializeDatabase, openReadOnlyDatabase, resolveDbPath, seedDatabase, type SeedCounts };

