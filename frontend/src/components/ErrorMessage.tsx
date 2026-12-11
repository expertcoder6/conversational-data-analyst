import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorMessageProps {
  message: string;
  code?: string;
  onRetry?: () => void;
  disabled?: boolean;
}

export function ErrorMessage({ message, code, onRetry, disabled = false }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50/80 p-4 text-red-900"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
      <div className="flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">Unable to complete request</span>
          {code ? (
            <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono text-[11px] text-red-700">
              {code}
            </span>
          ) : null}
        </div>
        <p className="text-sm text-red-800">{message}</p>
        {onRetry ? (
          <button
            type="button"
            disabled={disabled}
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Question
          </button>
        ) : null}
      </div>
    </div>
  );
}

