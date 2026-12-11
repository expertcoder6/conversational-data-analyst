import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { Send } from 'lucide-react';

interface ChatInputProps {
  onSubmit: (question: string) => Promise<boolean>;
  isLoading: boolean;
}

export function ChatInput({ onSubmit, isLoading }: ChatInputProps) {
  const [value, setValue] = useState('');

  async function submitCurrentValue() {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    const succeeded = await onSubmit(trimmed);
    if (succeeded) {
      setValue('');
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitCurrentValue();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitCurrentValue();
    }
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6"
    >
      <div className="mx-auto flex max-w-4xl items-end gap-2.5">
        <div className="flex-1">
          <label htmlFor="chat-question-input" className="sr-only">
            Ask a banking analytics question
          </label>
          <textarea
            id="chat-question-input"
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Ask a business question (e.g., Which branches have the highest rejection rate?)"
            className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <p className="mt-1 hidden text-[11px] text-slate-400 sm:block">
            Press Enter to send, Shift + Enter for a new line
          </p>
        </div>
        <button
          type="submit"
          disabled={isLoading || value.trim().length === 0}
          aria-label="Send question"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 transition-colors"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Ask</span>
        </button>
      </div>
    </form>
  );
}

