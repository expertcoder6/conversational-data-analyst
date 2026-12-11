import { AppError } from '../middleware/errorHandler';
import type { QueryIntent } from '../types/analyst';
import { MAX_RESULT_ROWS } from './sqlValidator';

export interface QueryPlan {
  intent: QueryIntent;
  sql: string;
  params: Array<string | number>;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

function extractTopLimit(questionLower: string, defaultLimit = 5): number {
  const digitMatch = /\btop\s+(\d+)\b/i.exec(questionLower);
  if (digitMatch && digitMatch[1]) {
    const parsed = Number.parseInt(digitMatch[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return Math.min(parsed, MAX_RESULT_ROWS);
    }
  }

  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    if (new RegExp(`\\btop\\s+${word}\\b`, 'i').test(questionLower)) {
      return Math.min(num, MAX_RESULT_ROWS);
    }
  }

  return defaultLimit;
}

function hasUnsafeSqlPattern(question: string): boolean {
  return /(;|--|\/\*|\b(drop|delete|insert|update|alter|truncate|pragma|attach)\s+(table|from|into|database)\b|\bunion\s+select\b)/i.test(
    question,
  );
}

export function planQuery(question: string): QueryPlan {
  const normalized = question.trim().toLowerCase();

  if (hasUnsafeSqlPattern(question)) {
    throw new AppError(
      'Invalid or unsafe query syntax detected. Please ask a plain-language banking question.',
      400,
      'UNSAFE_INPUT',
    );
  }

  // 1. Monthly onboarding applications by customer segment
  if (
    (/\b(month|monthly|trend|over time|per month)\b/.test(normalized) &&
      /\b(onboarding|application|applications)\b/.test(normalized)) ||
    /\bmonthly onboarding\b/.test(normalized)
  ) {
    return {
      intent: 'monthly_onboarding_by_segment',
      sql: `
        SELECT
          strftime('%Y-%m', submitted_at) AS month,
          SUM(CASE WHEN segment = 'Retail' THEN 1 ELSE 0 END) AS retail_applications,
          SUM(CASE WHEN segment = 'SME' THEN 1 ELSE 0 END) AS sme_applications,
          COUNT(*) AS total_applications
        FROM onboarding_applications
        GROUP BY strftime('%Y-%m', submitted_at)
        ORDER BY month ASC
        LIMIT 100
      `.trim(),
      params: [],
    };
  }

  // 2. Branches with highest rejection rate
  if (
    /\b(branch|branches)\b/.test(normalized) &&
    /\b(reject|rejected|rejection|rejections)\b/.test(normalized)
  ) {
    return {
      intent: 'branch_rejection_rates',
      sql: `
        SELECT
          b.branch_code,
          b.branch_name,
          b.region,
          COUNT(oa.id) AS total_applications,
          SUM(CASE WHEN oa.status = 'Rejected' THEN 1 ELSE 0 END) AS rejected_applications,
          ROUND(
            100.0 * SUM(CASE WHEN oa.status = 'Rejected' THEN 1 ELSE 0 END) / COUNT(oa.id),
            2
          ) AS rejection_rate_pct
        FROM onboarding_applications oa
        JOIN branches b ON oa.branch_id = b.id
        GROUP BY b.id, b.branch_code, b.branch_name, b.region
        ORDER BY rejection_rate_pct DESC, rejected_applications DESC
        LIMIT 100
      `.trim(),
      params: [],
    };
  }

  // 3. Compare retail and SME onboarding volumes
  if (
    (/\bretail\b/.test(normalized) && /\bsme\b/.test(normalized)) ||
    (/\b(compare|comparison|volume|volumes|breakdown)\b/.test(normalized) &&
      /\b(onboarding|segment|segments|applications)\b/.test(normalized))
  ) {
    return {
      intent: 'retail_vs_sme_onboarding',
      sql: `
        SELECT
          segment,
          COUNT(*) AS total_applications,
          SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved_applications,
          SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected_applications,
          SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending_applications
        FROM onboarding_applications
        GROUP BY segment
        ORDER BY total_applications DESC
        LIMIT 100
      `.trim(),
      params: [],
    };
  }

  // 4. Top N customers by transaction value
  if (
    /\b(customer|customers)\b/.test(normalized) &&
    /\b(transaction|transactions|value|amount|spend|spending|volume)\b/.test(normalized)
  ) {
    const limit = extractTopLimit(normalized, 5);
    return {
      intent: 'top_customers_by_transaction_value',
      sql: `
        SELECT
          c.customer_code,
          c.full_name AS customer_name,
          c.segment,
          COUNT(t.id) AS transaction_count,
          ROUND(SUM(t.amount), 2) AS total_transaction_value
        FROM transactions t
        JOIN customers c ON t.customer_id = c.id
        GROUP BY c.id, c.customer_code, c.full_name, c.segment
        ORDER BY total_transaction_value DESC
        LIMIT ?
      `.trim(),
      params: [limit],
    };
  }

  throw new AppError(
    'Sorry, I can currently answer questions about monthly onboarding applications by segment, branch rejection rates, retail vs. SME onboarding volumes, and top customers by transaction value.',
    400,
    'UNSUPPORTED_QUESTION',
  );
}

