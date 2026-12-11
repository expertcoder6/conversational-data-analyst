import { Sparkles } from 'lucide-react';

interface SuggestedQuestionsProps {
  questions: string[];
  onSelect: (question: string) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function SuggestedQuestions({
  questions,
  onSelect,
  disabled = false,
  compact = false,
}: SuggestedQuestionsProps) {
  if (questions.length === 0) return null;

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
        <span>Suggested Questions</span>
      </div>
      <div className={compact ? 'flex flex-col gap-1.5' : 'grid grid-cols-1 gap-2 sm:grid-cols-2'}>
        {questions.map((question) => (
          <button
            key={question}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(question)}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-left text-sm text-slate-700 shadow-xs hover:border-blue-300 hover:bg-blue-50/50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
          >
            {question}
          </button>
        ))}
      </div>
    </div>
  );
}

