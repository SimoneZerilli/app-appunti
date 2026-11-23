import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import type { SearchResult } from '@/lib/types';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const TYPE_ICONS: Record<string, string> = {
  task: '✓',
  project: '📁',
  idea: '💡',
  media: '🎬',
  reading: '📚',
  reminder: '⏰',
  gym: '💪',
};

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get<SearchResult[]>(`/api/search?q=${encodeURIComponent(q)}`);
        setResults(res);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!open) return null;

  const handleSelect = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border-soft bg-surface-2 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra di ricerca */}
        <div className="flex items-center border-b border-border-soft px-4 py-3">
          <span className="mr-3 text-lg text-zinc-400">🔍</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca in tutta l'app (task, idee, film, libri, progetti...)"
            className="w-full bg-transparent text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded px-2 py-1 text-xs text-zinc-400 hover:bg-surface-3 hover:text-zinc-200"
          >
            Esc
          </button>
        </div>

        {/* Contenitore risultati */}
        <div className="max-h-80 overflow-y-auto p-2">
          {loading && (
            <div className="p-4 text-center text-xs text-zinc-400">Ricerca in corso...</div>
          )}

          {!loading && query.trim().length >= 2 && results.length === 0 && (
            <div className="p-4 text-center text-xs text-zinc-400">
              Nessun risultato trovato per "{query}"
            </div>
          )}

          {!loading && query.trim().length < 2 && (
            <div className="p-4 text-center text-xs text-zinc-500">
              Digita almeno 2 caratteri per iniziare la ricerca
            </div>
          )}

          <div className="space-y-1">
            {results.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                onClick={() => handleSelect(item.path)}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors hover:bg-surface-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-sm">{TYPE_ICONS[item.type] || '•'}</span>
                  <div>
                    <p className="font-medium text-zinc-200">{item.title}</p>
                    {item.subtitle && <p className="text-[11px] text-zinc-500">{item.subtitle}</p>}
                  </div>
                </div>
                <span className="text-[10px] text-zinc-500">Vai →</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}