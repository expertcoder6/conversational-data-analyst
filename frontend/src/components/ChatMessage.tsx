import { Bot, User } from 'lucide-react';
import type { ChatMessageItem } from '../types/api';
import { AnalysisResult } from './AnalysisResult';
import { ErrorMessage } from './ErrorMessage';

interface ChatMessageProps {
  message: ChatMessageItem;
  onRetry?: (question: string) => void;
  isSubmitting?: boolean;
}

export function ChatMessage({ message, onRetry, isSubmitting = false }: ChatMessageProps) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-2xl items-start gap-2.5">
          <div className="rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xs">
            <p className="whitespace-pre-wrap">{message.content}</p>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
            <User className="h-4 w-4" />
          </div>
        </div>
      </div>
    );
  }

  if (message.role === 'error') {
    return (
      <ErrorMessage
        message={message.content}
        code={message.errorCode}
        onRetry={
          message.retryQuestion && onRetry
            ? () => onRetry(message.retryQuestion!)
            : undefined
        }
        disabled={isSubmitting}
      />
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
        <Bot className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        {message.analysis ? (
          <AnalysisResult analysis={message.analysis} />
        ) : (
          <p className="text-sm text-slate-800">{message.content}</p>
        )}
      </div>
    </div>
  );
}

