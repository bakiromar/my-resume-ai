'use client';

import {useLocale, useTranslations} from 'next-intl';
import {useState} from 'react';

type AskResponse =
  | {answer: string; sources: Array<{title: string; chunkId: string; text: string}>}
  | {error: string};

export default function AskMyResume() {
  const t = useTranslations();
  const locale = useLocale() as 'en' | 'ar';
  const [open, setOpen] = useState(false);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sources, setSources] = useState<Array<{title: string; chunkId: string; text: string}>>([]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Clear previous state before starting a new request (keeps UI consistent).
    setError(null);
    setAnswer(null);
    setSources([]);
    

    const q = query.trim();
    if (!q) return;

    setLoading(true);
    try {
      // Keep the request minimal; locale is used server-side for language + resume selection.
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({query: q, locale})
      });

      const data = (await res.json()) as AskResponse;

      if (!res.ok) {
        setError('error' in data ? data.error : 'Request failed');
        return;
      }

      if ('answer' in data) {
        setAnswer(data.answer);
        setSources(data.sources ?? []);
      } else {
        setError('Unexpected response');
      }

    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {!open && (
        // Floating entry point; expands into a small "chat" panel.
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 z-50 rounded-full bg-black px-6 py-3 text-base font-semibold text-white shadow-lg ring-1 ring-black/10 dark:bg-white dark:text-black dark:ring-white/20"
        >
          {locale === 'ar' ? 'اسألني' : 'Ask Me'}
        </button>
      )}
  
      {open && (
        <section className="fixed bottom-6 right-6 z-50 w-[360px] max-w-[calc(100vw-3rem)] max-h-[70vh] overflow-hidden rounded-xl border border-black/10 bg-white/90 p-4 shadow-lg backdrop-blur dark:border-white/10 dark:bg-black/60">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">
              {t('ai.title')}
            </h2>
  
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md border border-black/10 px-2 py-1 text-xs text-black dark:border-white/10 dark:text-zinc-50"
            >
              {locale === 'ar' ? 'إغلاق' : 'Close'}
            </button>
          </div>

          <div className="mt-3 max-h-[60vh] overflow-y-auto overscroll-contain pr-1">
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
              <input
                className="flex-1 rounded-md border border-black/10 bg-transparent px-3 py-2 text-sm text-black outline-none dark:border-white/10 dark:text-zinc-50"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('ai.placeholder')}
              />

              <button
                type="submit"
                disabled={loading}
                className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-60 dark:bg-white dark:text-black"
              >
                {loading ? '…' : t('ai.button')}
              </button>
            </form>

            {error && (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>
            )}

            {answer && (
              <div className="mt-4 rounded-md bg-black/[0.03] p-3 text-sm text-zinc-800 dark:bg-white/[0.06] dark:text-zinc-100 whitespace-pre-wrap">
                {answer}
              </div>
            )}

            {sources.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-black dark:text-zinc-50">Sources</h3>
                {/* Show the exact snippets used for the answer so users can verify/cross-check. */}
                <ul className="mt-2 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                  {sources.slice(0, 3).map((s) => (
                    <li
                      key={s.chunkId}
                      className="rounded-md border border-black/10 p-3 dark:border-white/10"
                    >
                      <div className="font-medium text-black dark:text-zinc-50">
                        {s.title}
                      </div>
                      <div className="mt-1">{s.text}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}