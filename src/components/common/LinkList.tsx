import { useState } from 'react';
import type { LinkItem } from '@/lib/types';
import { youtubeEmbedUrl } from '@/lib/types';

/** Badge con il tipo di link. */
function KindBadge({ kind }: { kind: LinkItem['kind'] }) {
  const styles = {
    youtube: 'bg-red-900/50 text-red-200',
    instagram: 'bg-pink-900/50 text-pink-200',
    generico: 'bg-zinc-800 text-zinc-300',
  } as const;
  const labels = { youtube: 'YouTube', instagram: 'Instagram', generico: 'Link' };
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] ${styles[kind]}`}>{labels[kind]}</span>
  );
}

/** Embed YouTube con caricamento differito (click-to-play, niente iframe finché non serve). */
function YoutubeEmbed({ url }: { url: string }) {
  const [attivo, setAttivo] = useState(false);
  const embed = youtubeEmbedUrl(url);
  if (!embed) return null;

  if (!attivo) {
    return (
      <button
        onClick={() => setAttivo(true)}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-border-soft bg-surface-3 py-3 text-sm text-zinc-300 hover:border-accent"
      >
        ▶ Carica anteprima video
      </button>
    );
  }
  return (
    <iframe
      src={embed}
      title="Anteprima video YouTube"
      className="aspect-video w-full rounded-lg border border-border-soft"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
      allowFullScreen
      loading="lazy"
    />
  );
}

/** Lista dei link allegati con embed YouTube sicuro e apertura in nuova scheda. */
export function LinkList({ links }: { links: LinkItem[] }) {
  if (links.length === 0) return null;
  return (
    <div className="mt-2 space-y-2">
      {links.map((link) => {
        const isYoutube = link.kind === 'youtube' && youtubeEmbedUrl(link.url);
        return (
          <div key={link.id} className="rounded-lg border border-border-soft bg-surface-3/50 p-2">
            <div className="flex items-center gap-2">
              <KindBadge kind={link.kind} />
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 truncate text-xs text-accent hover:underline"
                title={link.url}
              >
                {link.label || link.url}
              </a>
            </div>
            {isYoutube && (
              <div className="mt-2">
                <YoutubeEmbed url={link.url} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
