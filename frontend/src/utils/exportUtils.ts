import type { TableRow } from '../types/api';

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function tableToCsv(columns: string[], rows: TableRow[]): string {
  if (columns.length === 0) return '';
  const header = columns.map(escapeCsvCell).join(',');
  const body = rows.map((row) => columns.map((col) => escapeCsvCell(row[col])).join(','));
  return [header, ...body].join('\n');
}

export function tableToJson(rows: TableRow[]): string {
  return JSON.stringify(rows, null, 2);
}

export async function copyToClipboard(
  text: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return { ok: false, error: 'Clipboard API is unavailable in this browser context.' };
    }
    await navigator.clipboard.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Clipboard permission denied.' };
  }
}

export function formatColumnHeader(col: string): string {
  return col
    .replace(/_/g, ' ')
    .replace(/\bpct\b/i, '(%)')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatCellValue(value: string | number | null | undefined, column: string): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number') {
    if (column.includes('rate_pct')) {
      return `${value.toFixed(2)}%`;
    }
    if (column.includes('value') || column.includes('amount')) {
      return `$${value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
    return value.toLocaleString('en-US');
  }
  return String(value);
}

