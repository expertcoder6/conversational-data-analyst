export type QueryIntent =
  | 'monthly_onboarding_by_segment'
  | 'branch_rejection_rates'
  | 'retail_vs_sme_onboarding'
  | 'top_customers_by_transaction_value';

export type AllowedTableName =
  | 'branches'
  | 'customers'
  | 'onboarding_applications'
  | 'transactions';

export interface KpiCard {
  label: string;
  value: string | number;
  subtitle?: string;
}

export type TableRow = Record<string, string | number | null>;

export interface TableData {
  columns: string[];
  rows: TableRow[];
}

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
}

export interface ChartSpec {
  type: 'bar' | 'line';
  title: string;
  xKey: string;
  series: ChartSeries[];
  data: Array<Record<string, string | number>>;
}

export interface QueryMetadata {
  intent: QueryIntent;
  tablesUsed: AllowedTableName[];
  rowCount: number;
  executionMs: number;
}

export interface AnalystResponseData {
  answer: string;
  kpis: KpiCard[];
  table: TableData;
  chart: ChartSpec;
  metadata: QueryMetadata;
}

export interface SchemaColumnInfo {
  name: string;
  type: string;
  description: string;
}

export interface SchemaTableInfo {
  name: AllowedTableName;
  description: string;
  rowCount: number;
  columns: SchemaColumnInfo[];
}

export interface SchemaResponseData {
  tables: SchemaTableInfo[];
  sampleQuestions: string[];
}

