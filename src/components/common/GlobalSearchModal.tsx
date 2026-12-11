import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import type { SearchResult } from '@/lib/types';
import {
  IconCheckSquare,
  IconFolder,
  IconLightbulb,
  IconTv,
  IconBook,
  IconBell,
  IconDumbbell,
  IconSearch,
} from '@/components/common/Icons';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

function ResultIcon({ type }: { type: string }) {
  switch (type) {
    case 'task':
      return <IconCheckSquare className="h-4 w-4 text-blue-400" />;
    case 'project':
      return <IconFolder className="h-4 w-4 text-purple-400" />;
    case 'idea':
      return <IconLightbulb className="h-4 w-4 text-amber-400" />;
    case 'media':
      return <IconTv className="h-4 w-4 text-emerald-400" />;
    case 'reading':
      return <IconBook className="h-4 w-4 text-cyan-400" />;
    case 'reminder':
      return <IconBell className="h-4 w-4 text-orange-400" />;
    case 'gym':
      return <IconDumbbell className="h-4 w-4 text-red-400" />;
    default:
      return <span className="h-2 w-2 rounded-full bg-zinc-400" />;
  }
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    } else {
      setQuery('');
      setResults([]);
    }
  }, [open, onClose]);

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
          <IconSearch className="mr-3 h-4 w-4 text-zinc-400 shrink-0" />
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
                  <ResultIcon type={item.type} />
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