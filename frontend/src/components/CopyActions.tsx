import { useState, type RefObject } from 'react';
import { Check, Code2, Copy, FileSpreadsheet, FileText } from 'lucide-react';
import type { ChartSpec, TableData } from '../types/api';
import { copyToClipboard, tableToCsv, tableToJson } from '../utils/exportUtils';

interface CopyActionsProps {
  answer: string;
  table: TableData;
  chart: ChartSpec;
  chartContainerRef: RefObject<HTMLDivElement>;
}

type CopyTarget = 'answer' | 'csv' | 'json' | 'chart';

export function CopyActions({ answer, table, chart, chartContainerRef }: CopyActionsProps) {
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  async function handleCopy(target: CopyTarget, content: string, successLabel: string) {
    const result = await copyToClipboard(content);
    if (result.ok) {
      setCopiedTarget(target);
      setIsError(false);
      setStatusMessage(successLabel);
      setTimeout(() => {
        setCopiedTarget(null);
        setStatusMessage(null);
      }, 2200);
    } else {
      setCopiedTarget(null);
      setIsError(true);
      setStatusMessage(result.error);
      setTimeout(() => setStatusMessage(null), 3000);
    }
  }

  function handleCopyChart() {
    const svg = chartContainerRef.current?.querySelector('svg');
    if (svg) {
      const serializer = new XMLSerializer();
      const svgMarkup = serializer.serializeToString(svg);
      void handleCopy('chart', svgMarkup, 'Chart SVG copied');
      return;
    }
    const fallbackData = JSON.stringify({ title: chart.title, data: chart.data }, null, 2);
    void handleCopy('chart', fallbackData, 'Chart data copied');
  }

  const buttonClass =
    'inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handleCopy('answer', answer, 'Answer copied')}
          className={buttonClass}
        >
          {copiedTarget === 'answer' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-500" />
          )}
          Copy Answer
        </button>

        <button
          type="button"
          onClick={() =>
            void handleCopy('csv', tableToCsv(table.columns, table.rows), 'CSV copied')
          }
          className={buttonClass}
        >
          {copiedTarget === 'csv' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500" />
          )}
          Copy CSV
        </button>

        <button
          type="button"
          onClick={() => void handleCopy('json', tableToJson(table.rows), 'JSON copied')}
          className={buttonClass}
        >
          {copiedTarget === 'json' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Code2 className="h-3.5 w-3.5 text-slate-500" />
          )}
          Copy JSON
        </button>

        <button type="button" onClick={handleCopyChart} className={buttonClass}>
          {copiedTarget === 'chart' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <FileText className="h-3.5 w-3.5 text-slate-500" />
          )}
          Copy Chart SVG
        </button>
      </div>

      {statusMessage ? (
        <span
          role="status"
          className={`text-xs font-medium ${isError ? 'text-red-600' : 'text-emerald-600'}`}
        >
          {statusMessage}
        </span>
      ) : null}
    </div>
  );
}
