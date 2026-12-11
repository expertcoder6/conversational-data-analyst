import type { TableData } from '../types/api';
import { formatCellValue, formatColumnHeader } from '../utils/exportUtils';

interface DataTableProps {
  table: TableData;
}

export function DataTable({ table }: DataTableProps) {
  if (table.columns.length === 0 || table.rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        No tabular rows returned for this query.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50">
          <tr>
            {table.columns.map((col) => (
              <th
                key={col}
                scope="col"
                className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                {formatColumnHeader(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-slate-50/80 transition-colors">
              {table.columns.map((col) => {
                const raw = row[col];
                const isNumeric = typeof raw === 'number';
                return (
                  <td
                    key={col}
                    className={`whitespace-nowrap px-4 py-2.5 text-slate-700 ${
                      isNumeric ? 'font-mono text-xs sm:text-sm' : ''
                    }`}
                  >
                    {formatCellValue(raw, col)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

