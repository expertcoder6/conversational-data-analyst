import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Database,
  Menu,
  MessageSquarePlus,
  RefreshCw,
  X,
} from 'lucide-react';
import { ChatInput } from './components/ChatInput';
import { ChatWindow } from './components/ChatWindow';
import { SuggestedQuestions } from './components/SuggestedQuestions';
import {
  ApiRequestError,
  askQuestion,
  fetchHealth,
  fetchSchema,
} from './services/apiClient';
import type { ChatMessageItem, HealthData, SchemaTableInfo } from './types/api';

const DEFAULT_SAMPLE_QUESTIONS = [
  'Show monthly onboarding applications by customer segment.',
  'Which branches have the highest rejection rate?',
  'Compare retail and SME onboarding volumes.',
  'Show the top five customers by transaction value.',
];

function createMessageId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function App() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [tables, setTables] = useState<SchemaTableInfo[]>([]);
  const [sampleQuestions, setSampleQuestions] = useState<string[]>(DEFAULT_SAMPLE_QUESTIONS);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const loadBackendMetadata = useCallback(async () => {
    try {
      const [healthData, schemaData] = await Promise.all([fetchHealth(), fetchSchema()]);
      setHealth(healthData);
      setTables(schemaData.tables);
      if (schemaData.sampleQuestions.length > 0) {
        setSampleQuestions(schemaData.sampleQuestions);
      }
      setConnectionError(null);
    } catch (err) {
      setHealth(null);
      const msg =
        err instanceof ApiRequestError
          ? err.message
          : 'Unable to connect to the analytics backend.';
      setConnectionError(msg);
    }
  }, []);

  useEffect(() => {
    void loadBackendMetadata();
  }, [loadBackendMetadata]);

  async function handleSendQuestion(rawQuestion: string): Promise<boolean> {
    const question = rawQuestion.trim();
    if (!question || isSubmitting) return false;

    const userMsg: ChatMessageItem = {
      id: createMessageId(),
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsSubmitting(true);
    setSidebarOpen(false);

    try {
      const analysis = await askQuestion(question);
      const assistantMsg: ChatMessageItem = {
        id: createMessageId(),
        role: 'assistant',
        content: analysis.answer,
        timestamp: new Date().toISOString(),
        analysis,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setConnectionError(null);
      return true;
    } catch (err) {
      const apiErr =
        err instanceof ApiRequestError
          ? err
          : new ApiRequestError('An unexpected error occurred while analyzing your question.');

      const errorMsg: ChatMessageItem = {
        id: createMessageId(),
        role: 'error',
        content: apiErr.message,
        errorCode: apiErr.code,
        retryQuestion: question,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleClearConversation() {
    if (isSubmitting) return;
    setMessages([]);
    setSidebarOpen(false);
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-20 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-slate-900">Conversational Data Analyst</h1>
              <p className="text-[11px] text-slate-500">Banking Analytics</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <button
            type="button"
            onClick={handleClearConversation}
            disabled={isSubmitting || messages.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Conversation
          </button>

          <SuggestedQuestions
            questions={sampleQuestions}
            onSelect={(q) => void handleSendQuestion(q)}
            disabled={isSubmitting}
            compact
          />

          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Database className="h-3.5 w-3.5 text-slate-600" />
              <span>Available Datasets</span>
            </div>
            {tables.length > 0 ? (
              <ul className="space-y-2">
                {tables.map((table) => (
                  <li
                    key={table.name}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {table.name}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
                        {table.rowCount} rows
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{table.description}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500">
                {connectionError ? 'Dataset metadata unavailable.' : 'Loading datasets...'}
              </p>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-slate-900">
                Conversational Data Analyst
              </h2>
              <p className="truncate text-xs text-slate-500">
                Natural-language insights across branches, customers, onboarding, and transactions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium">
              <Activity
                className={`h-3.5 w-3.5 ${health ? 'text-emerald-600' : 'text-red-500'}`}
              />
              {health ? (
                <span className="text-slate-700">
                  Connected ({health.aiMode})
                </span>
              ) : (
                <span className="text-red-600">Disconnected</span>
              )}
            </div>

            {connectionError ? (
              <button
                type="button"
                onClick={() => void loadBackendMetadata()}
                title="Reconnect to backend"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Retry</span>
              </button>
            ) : null}
          </div>
        </header>

        {connectionError ? (
          <div
            role="status"
            className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 sm:px-6"
          >
            {connectionError}
          </div>
        ) : null}

        <ChatWindow
          messages={messages}
          isLoading={isSubmitting}
          sampleQuestions={sampleQuestions}
          onSelectQuestion={(q) => void handleSendQuestion(q)}
          onRetryQuestion={(q) => void handleSendQuestion(q)}
        />

        <ChatInput onSubmit={handleSendQuestion} isLoading={isSubmitting} />
      </div>
    </div>
  );
}

export default App;
