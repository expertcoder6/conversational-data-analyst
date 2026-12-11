import { SAMPLE_QUESTIONS, SCHEMA_CATALOG } from '../ai/schemaCatalog';
import { openReadOnlyDatabase } from '../database';
import type { SchemaResponseData, SchemaTableInfo } from '../types/analyst';

export function getSchemaOverview(dbPath?: string): SchemaResponseData {
  const db = openReadOnlyDatabase(dbPath);
  try {
    const tables: SchemaTableInfo[] = SCHEMA_CATALOG.map((table) => {
      const row = db.prepare(`SELECT COUNT(*) AS count FROM ${table.name}`).get() as {
        count: number;
      };
      return {
        name: table.name,
        description: table.description,
        rowCount: row.count,
        columns: table.columns,
      };
    });

    return {
      tables,
      sampleQuestions: SAMPLE_QUESTIONS,
    };
  } finally {
    db.close();
  }
}

