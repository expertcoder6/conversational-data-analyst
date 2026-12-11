import { validateSql } from '../ai/sqlValidator';
import { planQuery } from '../ai/queryPlanner';
import { openReadOnlyDatabase } from '../database';
import { AppError } from '../middleware/errorHandler';
import type {
  AnalystResponseData,
  ChartSpec,
  KpiCard,
  QueryIntent,
  TableRow,
} from '../types/analyst';

function buildPresentation(
  intent: QueryIntent,
  rows: TableRow[],
): { answer: string; kpis: KpiCard[]; chart: ChartSpec } {
  switch (intent) {
    case 'monthly_onboarding_by_segment': {
      const totalApps = rows.reduce((sum, r) => sum + Number(r.total_applications ?? 0), 0);
      const totalRetail = rows.reduce((sum, r) => sum + Number(r.retail_applications ?? 0), 0);
      const totalSme = rows.reduce((sum, r) => sum + Number(r.sme_applications ?? 0), 0);
      const firstMonth = rows[0]?.month ?? 'N/A';
      const lastMonth = rows[rows.length - 1]?.month ?? 'N/A';

      return {
        answer: `Across ${rows.length} months (${firstMonth} to ${lastMonth}), there were ${totalApps} onboarding applications: ${totalRetail} Retail and ${totalSme} SME.`,
        kpis: [
          { label: 'Total Applications', value: totalApps, subtitle: `${firstMonth} to ${lastMonth}` },
          { label: 'Retail Applications', value: totalRetail },
          { label: 'SME Applications', value: totalSme },
        ],
        chart: {
          type: 'line',
          title: 'Monthly Onboarding Applications by Segment',
          xKey: 'month',
          series: [
            { key: 'retail_applications', label: 'Retail', color: '#2563eb' },
            { key: 'sme_applications', label: 'SME', color: '#0d9488' },
          ],
          data: rows.map((r) => ({
            month: String(r.month ?? ''),
            retail_applications: Number(r.retail_applications ?? 0),
            sme_applications: Number(r.sme_applications ?? 0),
          })),
        },
      };
    }

    case 'branch_rejection_rates': {
      const topBranch = rows[0];
      const topName = String(topBranch?.branch_name ?? 'N/A');
      const topRate = Number(topBranch?.rejection_rate_pct ?? 0);
      const totalRejected = rows.reduce((sum, r) => sum + Number(r.rejected_applications ?? 0), 0);

      return {
        answer: `${topName} has the highest onboarding rejection rate at ${topRate}% (${topBranch?.rejected_applications ?? 0} of ${topBranch?.total_applications ?? 0} applications rejected).`,
        kpis: [
          { label: 'Highest Rejection Branch', value: topName, subtitle: `${topRate}% rejection rate` },
          { label: 'Peak Rejection Rate', value: `${topRate}%` },
          { label: 'Total Rejected (All Branches)', value: totalRejected },
        ],
        chart: {
          type: 'bar',
          title: 'Onboarding Rejection Rate (%) by Branch',
          xKey: 'branch_name',
          series: [{ key: 'rejection_rate_pct', label: 'Rejection Rate (%)', color: '#dc2626' }],
          data: rows.map((r) => ({
            branch_name: String(r.branch_name ?? ''),
            rejection_rate_pct: Number(r.rejection_rate_pct ?? 0),
          })),
        },
      };
    }

    case 'retail_vs_sme_onboarding': {
      const retail = rows.find((r) => r.segment === 'Retail');
      const sme = rows.find((r) => r.segment === 'SME');
      const retailTotal = Number(retail?.total_applications ?? 0);
      const smeTotal = Number(sme?.total_applications ?? 0);
      const combined = retailTotal + smeTotal;

      return {
        answer: `Retail accounts for ${retailTotal} onboarding applications (${combined > 0 ? Math.round((retailTotal / combined) * 100) : 0}%), compared to ${smeTotal} SME applications (${combined > 0 ? Math.round((smeTotal / combined) * 100) : 0}%).`,
        kpis: [
          { label: 'Total Applications', value: combined },
          { label: 'Retail Volume', value: retailTotal, subtitle: `${retail?.approved_applications ?? 0} approved` },
          { label: 'SME Volume', value: smeTotal, subtitle: `${sme?.approved_applications ?? 0} approved` },
        ],
        chart: {
          type: 'bar',
          title: 'Retail vs. SME Onboarding Volumes by Status',
          xKey: 'segment',
          series: [
            { key: 'approved_applications', label: 'Approved', color: '#16a34a' },
            { key: 'rejected_applications', label: 'Rejected', color: '#dc2626' },
            { key: 'pending_applications', label: 'Pending', color: '#d97706' },
          ],
          data: rows.map((r) => ({
            segment: String(r.segment ?? ''),
            approved_applications: Number(r.approved_applications ?? 0),
            rejected_applications: Number(r.rejected_applications ?? 0),
            pending_applications: Number(r.pending_applications ?? 0),
          })),
        },
      };
    }

    case 'top_customers_by_transaction_value': {
      const topCustomer = rows[0];
      const topName = String(topCustomer?.customer_name ?? 'N/A');
      const topValue = Number(topCustomer?.total_transaction_value ?? 0);
      const combinedTopValue = rows.reduce(
        (sum, r) => sum + Number(r.total_transaction_value ?? 0),
        0,
      );

      return {
        answer: `The top ${rows.length} customers generated $${combinedTopValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} in total transaction value, led by ${topName} ($${topValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}).`,
        kpis: [
          {
            label: 'Top Customer',
            value: topName,
            subtitle: `$${topValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          },
          {
            label: `Top ${rows.length} Combined Value`,
            value: `$${combinedTopValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          },
        ],
        chart: {
          type: 'bar',
          title: `Top ${rows.length} Customers by Transaction Value (USD)`,
          xKey: 'customer_name',
          series: [
            { key: 'total_transaction_value', label: 'Transaction Value ($)', color: '#4f46e5' },
          ],
          data: rows.map((r) => ({
            customer_name: String(r.customer_name ?? ''),
            total_transaction_value: Number(r.total_transaction_value ?? 0),
          })),
        },
      };
    }
  }
}

export function analyzeQuestion(question: string, dbPath?: string): AnalystResponseData {
  const startTime = performance.now();
  const plan = planQuery(question);
  const validation = validateSql(plan.sql);

  if (!validation.valid) {
    throw new AppError(
      `Query blocked by SQL security policy: ${validation.reason}`,
      400,
      'SQL_VALIDATION_FAILED',
    );
  }

  let rows: TableRow[];
  const db = openReadOnlyDatabase(dbPath);
  try {
    const stmt = db.prepare(validation.normalizedSql);
    rows = stmt.all(...plan.params) as TableRow[];
  } finally {
    db.close();
  }

  const columns = rows[0] ? Object.keys(rows[0]) : [];
  const presentation = buildPresentation(plan.intent, rows);
  const executionMs = Math.max(1, Math.round(performance.now() - startTime));

  return {
    answer: presentation.answer,
    kpis: presentation.kpis,
    table: {
      columns,
      rows,
    },
    chart: presentation.chart,
    metadata: {
      intent: plan.intent,
      tablesUsed: validation.tablesUsed,
      rowCount: rows.length,
      executionMs,
    },
  };
}

