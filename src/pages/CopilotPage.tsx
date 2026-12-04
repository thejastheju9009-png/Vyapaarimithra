import React, { useRef, useState } from 'react';
import { Bot, Loader2, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { speakText, startVoiceRecognition } from '../utils/speech';

interface CopilotMessage {
  role: 'user' | 'assistant';
  text: string;
  recommendations?: string[];
  explanation?: string;
  dataReferences?: string[];
}

const SAMPLE_QUESTIONS = [
  'How much profit did I make today?',
  'Which product sells the most?',
  'Which customers have pending payments?',
  'Which products should I reorder?',
  'Why are my expenses increasing?',
  'How much money do I need next week?',
  'Which products are not selling?',
];

export function CopilotPage() {
  const { shop, products, transactions, customers, customerPayments, language, apiFetch } = useApp();
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const stopMicRef = useRef<(() => void) | null>(null);

  const toggleMic = () => {
    setError('');
    if (listening) {
      stopMicRef.current?.();
      setListening(false);
      return;
    }
    setListening(true);
    stopMicRef.current = startVoiceRecognition(
      language,
      (transcript) => {
        setQuestion(transcript);
        setListening(false);
      },
      (msg) => {
        setError(msg);
        setListening(false);
      },
      () => setListening(false)
    );
  };

  const askQuestion = async (promptText: string) => {
    const q = promptText.trim();
    if (!q) return;
    setError('');
    setQuestion('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const resp = await apiFetch('/api/ai/copilot', {
        method: 'POST',
        body: JSON.stringify({
          question: q,
          language,
          shopName: shop?.businessName || 'My Shop',
          products,
          transactions,
          customers,
          customerPayments,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'AI Copilot failed');

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.answer || 'No response generated.',
          recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
          explanation: data.explanation,
          dataReferences: Array.isArray(data.dataReferences) ? data.dataReferences : [],
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach AI Copilot.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#16A36A]" />
              <span>AI Business Copilot</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Grounded strictly in your actual shop sales, expenses, inventory, and Khata records. Ask in English, Kannada, Hindi, or code-mixed speech.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askQuestion(q)}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-[#E8F7EF] dark:hover:bg-emerald-950/60 text-xs font-medium text-[#102A43] dark:text-slate-200 transition-colors text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="py-10 text-center space-y-2 text-sm text-slate-500">
            <p>Tap a quick question above or speak/type your own business question below.</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl ${
                  m.role === 'user'
                    ? 'bg-[#102A43] text-white ml-auto max-w-2xl'
                    : 'bg-[#F5F8FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 max-w-3xl space-y-3'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</p>
                  {m.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakText(m.text, language)}
                      aria-label="Listen to answer"
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
                    >
                      <Volume2 className="w-4 h-4 text-[#16A36A]" />
                    </button>
                  )}
                </div>

                {m.role === 'assistant' && m.recommendations && m.recommendations.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                    <div className="text-xs font-semibold text-[#16A36A]">Recommended Actions</div>
                    <ul className="list-disc pl-4 text-xs space-y-1 text-slate-700 dark:text-slate-300">
                      {m.recommendations.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {m.role === 'assistant' && m.explanation && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    <strong>Why:</strong> {m.explanation}
                  </p>
                )}

                {m.role === 'assistant' && m.dataReferences && m.dataReferences.length > 0 && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Data referenced: {m.dataReferences.join(' · ')}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500 p-3">
                <Loader2 className="w-4 h-4 animate-spin text-[#16A36A]" />
                <span>Calculating verified shop figures and preparing answer...</span>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askQuestion(question);
          }}
          className="flex flex-col sm:flex-row gap-2.5 pt-2"
        >
          <button
            type="button"
            onClick={toggleMic}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 shrink-0 ${
              listening ? 'bg-red-600 text-white' : 'bg-[#102A43] text-white'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{listening ? 'Listening...' : 'Speak'}</span>
          </button>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your sales, profit, inventory, or customer dues..."
            className="flex-1 min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#16A36A]"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="min-h-[48px] px-5 rounded-xl bg-[#16A36A] hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
}
