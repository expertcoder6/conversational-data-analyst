import type { AllowedTableName, SchemaColumnInfo } from '../types/analyst';

export interface CatalogTableDef {
  name: AllowedTableName;
  description: string;
  columns: SchemaColumnInfo[];
}

export const ALLOWED_TABLES: ReadonlySet<AllowedTableName> = new Set([
  'branches',
  'customers',
  'onboarding_applications',
  'transactions',
]);

export const SCHEMA_CATALOG: CatalogTableDef[] = [
  {
    name: 'branches',
    description: 'Bank branch locations and regional metadata.',
    columns: [
      { name: 'id', type: 'INTEGER', description: 'Primary key' },
      { name: 'branch_code', type: 'TEXT', description: 'Unique branch code (e.g., BR-001)' },
      { name: 'branch_name', type: 'TEXT', description: 'Branch display name' },
      { name: 'region', type: 'TEXT', description: 'Geographic region' },
      { name: 'city', type: 'TEXT', description: 'City name' },
      { name: 'created_at', type: 'TEXT', description: 'ISO timestamp' },
    ],
  },
  {
    name: 'customers',
    description: 'Customer master records across Retail and SME segments.',
    columns: [
      { name: 'id', type: 'INTEGER', description: 'Primary key' },
      { name: 'customer_code', type: 'TEXT', description: 'Unique customer code' },
      { name: 'full_name', type: 'TEXT', description: 'Customer or business name' },
      { name: 'segment', type: 'TEXT', description: 'Retail or SME' },
      { name: 'branch_id', type: 'INTEGER', description: 'Home branch ID (FK)' },
      { name: 'created_at', type: 'TEXT', description: 'ISO timestamp' },
    ],
  },
  {
    name: 'onboarding_applications',
    description: 'Customer onboarding applications with approval/rejection status.',
    columns: [
      { name: 'id', type: 'INTEGER', description: 'Primary key' },
      { name: 'application_code', type: 'TEXT', description: 'Unique application code' },
      { name: 'customer_id', type: 'INTEGER', description: 'Applicant customer ID (FK)' },
      { name: 'branch_id', type: 'INTEGER', description: 'Processing branch ID (FK)' },
      { name: 'segment', type: 'TEXT', description: 'Retail or SME' },
      { name: 'status', type: 'TEXT', description: 'Approved, Rejected, or Pending' },
      { name: 'rejection_reason', type: 'TEXT', description: 'Reason if rejected' },
      { name: 'submitted_at', type: 'TEXT', description: 'Submission ISO timestamp' },
    ],
  },
  {
    name: 'transactions',
    description: 'Customer financial transactions (Credit/Debit).',
    columns: [
      { name: 'id', type: 'INTEGER', description: 'Primary key' },
      { name: 'transaction_code', type: 'TEXT', description: 'Unique transaction code' },
      { name: 'customer_id', type: 'INTEGER', description: 'Customer ID (FK)' },
      { name: 'branch_id', type: 'INTEGER', description: 'Branch ID (FK)' },
      { name: 'amount', type: 'REAL', description: 'Transaction amount' },
      { name: 'currency', type: 'TEXT', description: 'ISO currency code (USD)' },
      { name: 'transaction_type', type: 'TEXT', description: 'Credit or Debit' },
      { name: 'transacted_at', type: 'TEXT', description: 'Transaction ISO timestamp' },
    ],
  },
];

export const SAMPLE_QUESTIONS: string[] = [
  'Show monthly onboarding applications by customer segment.',
  'Which branches have the highest rejection rate?',
  'Compare retail and SME onboarding volumes.',
  'Show the top five customers by transaction value.',
];

