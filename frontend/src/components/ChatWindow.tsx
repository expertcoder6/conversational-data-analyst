import { useEffect, useRef } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ChatMessageItem } from '../types/api';
import { ChatMessage } from './ChatMessage';
import { LoadingIndicator } from './LoadingIndicator';
import { SuggestedQuestions } from './SuggestedQuestions';

interface ChatWindowProps {
  messages: ChatMessageItem[];
  isLoading: boolean;
  sampleQuestions: string[];
  onSelectQuestion: (question: string) => void;
  onRetryQuestion: (question: string) => void;
}

export function ChatWindow({
  messages,
  isLoading,
  sampleQuestions,
  onSelectQuestion,
  onRetryQuestion,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isLoading]);

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <BarChart3 className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-slate-900">
              Ask a question about your banking data
            </h2>
            <p className="text-sm text-slate-600">
              Query customer segments, branch rejection rates, onboarding trends, and transaction
              values in plain English.
            </p>
          </div>

          <SuggestedQuestions
            questions={sampleQuestions}
            onSelect={onSelectQuestion}
            disabled={isLoading}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-4">
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            onRetry={onRetryQuestion}
            isSubmitting={isLoading}
          />
        ))}

        {isLoading ? <LoadingIndicator /> : null}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

