import { describe, expect, it } from 'vitest';
import { formatCellValue, tableToCsv, tableToJson } from './exportUtils';

describe('exportUtils', () => {
  it('generates properly escaped CSV preserving headers and numeric values', () => {
    const columns = ['branch_name', 'total_applications', 'rejection_rate_pct'];
    const rows = [
      { branch_name: 'Downtown, "Main"', total_applications: 16, rejection_rate_pct: 12.5 },
      { branch_name: 'Westside Commerce', total_applications: 16, rejection_rate_pct: 68.75 },
    ];

    const csv = tableToCsv(columns, rows);
    expect(csv).toBe(
      [
        'branch_name,total_applications,rejection_rate_pct',
        '"Downtown, ""Main""",16,12.5',
        'Westside Commerce,16,68.75',
      ].join('\n'),
    );
  });

  it('generates formatted JSON for table rows', () => {
    const json = tableToJson([{ segment: 'Retail', total: 57 }]);
    expect(JSON.parse(json)).toEqual([{ segment: 'Retail', total: 57 }]);
  });

  it('formats currency and percentage cells cleanly', () => {
    expect(formatCellValue(135900, 'total_transaction_value')).toBe('$135,900.00');
    expect(formatCellValue(68.75, 'rejection_rate_pct')).toBe('68.75%');
    expect(formatCellValue(57, 'total_applications')).toBe('57');
  });
});

