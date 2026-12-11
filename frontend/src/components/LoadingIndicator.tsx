import { Loader2 } from 'lucide-react';

export function LoadingIndicator() {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      role="status"
      aria-live="polite"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
      <div className="flex-1 space-y-2.5">
        <p className="text-sm font-medium text-slate-700">Analyzing banking data...</p>
        <div className="space-y-2 animate-pulse">
          <div className="h-3 w-3/4 rounded bg-slate-200" />
          <div className="h-3 w-1/2 rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

