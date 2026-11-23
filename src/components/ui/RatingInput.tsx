import { useState } from 'react';

interface RatingInputProps {
  value: number | null | undefined;
  onChange: (value: number | null) => void;
  readOnly?: boolean;
}

/** Rating 1-10 con mezzi punti: stelle cliccabili (ogni stella = 2 punti). */
export function RatingInput({ value, onChange, readOnly }: RatingInputProps) {
  const [hover, setHover] = useState<number | null>(null);
  const attuale = hover ?? value ?? 0;

  if (readOnly) {
    return (
      <span className="text-sm text-amber-300" title={`${value ?? '—'}/10`}>
        {value == null ? '—' : `${value}/10 ★`}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-nowrap items-center whitespace-nowrap" onMouseLeave={() => setHover(null)}>
        {[1, 2, 3, 4, 5].map((stella) => {
          const piena = attuale >= stella * 2;
          const mezza = attuale === stella * 2 - 1;
          return (
            <span key={stella} className="relative inline-block">
              {/* metà stella (mezzo punto) */}
              <button
                type="button"
                onMouseEnter={() => setHover(stella * 2 - 1)}
                onClick={() => onChange(value === stella * 2 - 1 ? null : stella * 2 - 1)}
                className="absolute inset-y-0 left-0 w-1/2 text-lg leading-none text-transparent hover:text-amber-200"
                title={`${stella * 2 - 1}/10`}
                aria-label={`${stella * 2 - 1} su 10`}
              >
                ★
              </button>
              {/* stella intera (2 punti) */}
              <button
                type="button"
                onMouseEnter={() => setHover(stella * 2)}
                onClick={() => onChange(value === stella * 2 ? null : stella * 2)}
                className={`text-lg leading-none transition-colors ${
                  piena || mezza ? 'text-amber-300' : 'text-zinc-600'
                } hover:text-amber-200`}
                title={`${stella * 2}/10`}
                aria-label={`${stella * 2} su 10`}
              >
                {piena ? '★' : mezza ? '⯪' : '☆'}
              </button>
            </span>
          );
        })}
      </div>
      <span className="text-xs text-zinc-500">{value != null ? `${value}/10` : '—'}</span>
      {value != null && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-xs text-zinc-500 hover:text-zinc-300"
          title="Rimuovi rating"
        >
          ✕
        </button>
      )}
    </div>
  );
}
