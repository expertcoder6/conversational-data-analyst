import { useRef } from 'react';
import { Clock, Database } from 'lucide-react';
import type { AnalystResponseData } from '../types/api';
import { ChartRenderer } from './ChartRenderer';
import { CopyActions } from './CopyActions';
import { DataTable } from './DataTable';
import { KpiCards } from './KpiCards';

interface AnalysisResultProps {
  analysis: AnalystResponseData;
}

export function AnalysisResult({ analysis }: AnalysisResultProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-slate-800">{analysis.answer}</p>

      <KpiCards kpis={analysis.kpis} />

      <ChartRenderer chart={analysis.chart} chartContainerRef={chartContainerRef} />

      <DataTable table={analysis.table} />

      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Database className="h-3.5 w-3.5" />
          Tables: {analysis.metadata.tablesUsed.join(', ')}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {analysis.metadata.rowCount} rows · {analysis.metadata.executionMs} ms
        </span>
      </div>

      <CopyActions
        answer={analysis.answer}
        table={analysis.table}
        chart={analysis.chart}
        chartContainerRef={chartContainerRef}
      />
    </div>
  );
}
