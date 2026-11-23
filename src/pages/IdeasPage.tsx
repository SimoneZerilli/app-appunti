import { useEffect, useState } from 'react';
import { useDataStore } from '@/store/dataStore';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Label } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { TagChip } from '@/components/ui/TagChip';
import { LinkList } from '@/components/common/LinkList';
import type { IdeaItem, LinkInput } from '@/lib/types';

const STATI = ['bozza', 'da_esplorare', 'archiviata'] as const;

const ETICHETTA_STATO: Record<string, string> = {
  bozza: 'Bozza',
  da_esplorare: 'Da esplorare',
  archiviata: 'Archiviata',
};

const COLORE_STATO: Record<string, string> = {
  bozza: 'bg-zinc-700/60 text-zinc-300',
  da_esplorare: 'bg-amber-900/50 text-amber-300',
  archiviata: 'bg-zinc-800 text-zinc-500',
};

const CATEGORIE_SUGGERITE = [
  'personale',
  'lavoro',
  'progetto',
  'viaggio',
  'acquisto',
  'altro',
] as const;

const COLORE_CATEGORIA: Record<string, string> = {
  personale: 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10',
  lavoro: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
  progetto: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  viaggio: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  acquisto: 'text-pink-400 border-pink-500/30 bg-pink-500/10',
  altro: 'text-zinc-400 border-zinc-500/30 bg-zinc-500/10',
};

/** Pagina Idee: cattura rapida, note e spunti con tag, categorie e link. */
export function IdeasPage() {
  const { ideas, fetchIdeas, saveIdea, deleteIdea } = useDataStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IdeaItem | null>(null);
  const [titolo, setTitolo] = useState('');
  const [contenuto, setContenuto] = useState('');
  const [categoria, setCategoria] = useState('');
  const [stato, setStato] = useState<string>('bozza');
  const [tagNames, setTagNames] = useState('');
  const [links, setLinks] = useState<LinkInput[]>([]);

  // Filtri e ricerca full-text
  const [filtroStato, setFiltroStato] = useState('tutti');
  const [filtroCategoria, setFiltroCategoria] = useState('tutte');
  const [ricerca, setRicerca] = useState('');

  // Cattura rapida
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<string>('');

  useEffect(() => {
    fetchIdeas().catch(() => {});
  }, [fetchIdeas]);

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await saveIdea({
      title: quickTitle.trim(),
      category: quickCategory || null,
      status: 'bozza',
      tagNames: [],
      links: [],
    });
    setQuickTitle('');
    setQuickCategory('');
  };

  const apriModale = (i?: IdeaItem) => {
    setEditing(i ?? null);
    setTitolo(i?.title ?? '');
    setContenuto(i?.content ?? '');
    setCategoria(i?.category ?? '');
    setStato(i?.status ?? 'bozza');
    setTagNames(i?.tags?.map((t) => t.name).join(', ') ?? '');
    setLinks(i?.links?.map((l) => ({ url: l.url, label: l.label ?? '' })) ?? []);
    setModalOpen(true);
  };

  const salva = async () => {
    if (!titolo.trim()) return;
    await saveIdea({
      id: editing?.id,
      title: titolo.trim(),
      content: contenuto.trim() || null,
      category: categoria.trim() || null,
      status: stato,
      tagNames: tagNames
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      links: links.filter((l) => l.url.trim()),
    });
    setModalOpen(false);
  };

  const filtrate = ideas.filter((i) => {
    if (filtroStato !== 'tutti' && i.status !== filtroStato) return false;
    if (filtroCategoria !== 'tutte' && i.category?.toLowerCase() !== filtroCategoria.toLowerCase()) {
      return false;
    }
    const query = ricerca.toLowerCase().trim();
    if (query) {
      const matchTitle = i.title.toLowerCase().includes(query);
      const matchContent = i.content ? i.content.toLowerCase().includes(query) : false;
      const matchCategory = i.category ? i.category.toLowerCase().includes(query) : false;
      const matchTags = i.tags ? i.tags.some((t) => t.name.toLowerCase().includes(query)) : false;
      if (!matchTitle && !matchContent && !matchCategory && !matchTags) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Idee & Spunti</h2>
          <p className="text-xs text-zinc-400">Cattura rapidamente pensieri, progetti futuri o ispirazioni</p>
        </div>
        <Button onClick={() => apriModale()}>+ Nuova idea dettagliata</Button>
      </div>

      {/* Cattura rapida */}
      <form
        onSubmit={handleQuickCapture}
        className="rounded-xl border border-border-soft bg-surface-2 p-3 sm:p-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Cattura un'idea al volo (premi Invio per salvare)…"
            className="flex-1"
          />
          <div className="flex gap-2">
            <select
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value)}
              className="rounded-lg border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-300 focus:outline-none"
            >
              <option value="">Nessuna categoria</option>
              {CATEGORIE_SUGGERITE.map((c) => (
                <option key={c} value={c}>
                  {c.charAt(0).toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
            <Button type="submit" variant="primary">
              Cattura
            </Button>
          </div>
        </div>
      </form>

      {/* Filtri & Ricerca Full-Text */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={ricerca}
          onChange={(e) => setRicerca(e.target.value)}
          placeholder="Cerca per titolo, contenuto o tag…"
          className="w-full sm:w-64"
        />
        <select
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
          className="rounded-lg border border-border-soft bg-surface-2 px-3 py-2 text-sm text-zinc-100"
        >
          <option value="tutte">Tutte le categorie</option>
          {CATEGORIE_SUGGERITE.map((c) => (
            <option key={c} value={c}>
              {c.charAt(0).toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
        <select
          value={filtroStato}
          onChange={(e) => setFiltroStato(e.target.value)}
          className="rounded-lg border border-border-soft bg-surface-2 px-3 py-2 text-sm text-zinc-100"
        >
          <option value="tutti">Tutti gli stati</option>
          {STATI.map((s) => (
            <option key={s} value={s}>
              {ETICHETTA_STATO[s]}
            </option>
          ))}
        </select>
      </div>

      {/* Lista */}
      {ideas.length === 0 ? (
        <EmptyState
          title="Nessuna idea salvata"
          description="Usa la barra sopra per catturare il tuo primo pensiero al volo!"
        />
      ) : filtrate.length === 0 ? (
        <EmptyState
          title="Nessun risultato trovato"
          description="Nessuna idea corrisponde ai filtri di ricerca impostati."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtrate.map((i) => {
            const catClass = i.category
              ? COLORE_CATEGORIA[i.category.toLowerCase()] ?? 'text-zinc-300 border-zinc-700 bg-zinc-800'
              : '';
            return (
              <div
                key={i.id}
                className="flex flex-col justify-between rounded-xl border border-border-soft bg-surface-2 p-4 transition-colors hover:border-zinc-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-100">{i.title}</p>
                      {i.category && (
                        <span
                          className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${catClass}`}
                        >
                          {i.category}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => apriModale(i)}
                        className="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-surface-3 hover:text-zinc-200"
                        title="Modifica"
                      >
                        ✎
                      </button>
                      <button
                        onClick={() => deleteIdea(i.id)}
                        className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-900/40"
                        title="Elimina"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <span
                    className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${COLORE_STATO[i.status]}`}
                  >
                    {ETICHETTA_STATO[i.status]}
                  </span>

                  {i.content && (
                    <p className="mt-2.5 whitespace-pre-wrap text-xs text-zinc-300 leading-relaxed">
                      {i.content}
                    </p>
                  )}
                </div>

                <div className="mt-3 space-y-2 pt-2 border-t border-border-soft/50">
                  {i.tags && i.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {i.tags.map((t) => (
                        <TagChip key={t.id} name={t.name} />
                      ))}
                    </div>
                  )}

                  {i.links && i.links.length > 0 && (
                    <div>
                      <LinkList links={i.links} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modale Idea Dettagliata */}
      <Modal
        open={modalOpen}
        title={editing ? 'Modifica idea' : 'Nuova idea'}
        onClose={() => setModalOpen(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            salva();
          }}
        >
          <div>
            <Label>Titolo</Label>
            <Input
              value={titolo}
              onChange={(e) => setTitolo(e.target.value)}
              placeholder="es. Idea per applicazione mobile..."
              autoFocus
            />
          </div>

          <div>
            <Label>Contenuto / Dettagli</Label>
            <Textarea
              rows={4}
              value={contenuto}
              onChange={(e) => setContenuto(e.target.value)}
              placeholder="Descrivi l'idea, appunti, bozze o considerazioni..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Categoria</Label>
              <div className="space-y-1.5">
                <Input
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  placeholder="es. personale, lavoro..."
                />
                <div className="flex flex-wrap gap-1">
                  {CATEGORIE_SUGGERITE.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setCategoria(c)}
                      className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-zinc-200"
                    >
                      +{c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <Label>Stato</Label>
              <select
                value={stato}
                onChange={(e) => setStato(e.target.value)}
                className="w-full rounded-lg border border-border-soft bg-surface-2 px-3 py-2 text-sm text-zinc-100"
              >
                {STATI.map((s) => (
                  <option key={s} value={s}>
                    {ETICHETTA_STATO[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <Label>Tag (separati da virgola)</Label>
            <Input
              value={tagNames}
              onChange={(e) => setTagNames(e.target.value)}
              placeholder="es. casa, startup, lettura"
            />
          </div>

          <div>
            <Label>Link allegati (YouTube, Instagram o URL web)</Label>
            <div className="space-y-2">
              {links.map((l, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={l.url}
                    onChange={(e) => {
                      const nuova = [...links];
                      nuova[idx] = { ...nuova[idx], url: e.target.value };
                      setLinks(nuova);
                    }}
                    placeholder="https://…"
                    className="flex-1"
                  />
                  <Input
                    value={l.label ?? ''}
                    onChange={(e) => {
                      const nuova = [...links];
                      nuova[idx] = { ...nuova[idx], label: e.target.value };
                      setLinks(nuova);
                    }}
                    placeholder="Etichetta (opz.)"
                    className="w-32"
                  />
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => setLinks(links.filter((_, j) => j !== idx))}
                  >
                    ✕
                  </Button>
                </div>
              ))}
              <Button
                variant="ghost"
                type="button"
                onClick={() => setLinks([...links, { url: '', label: '' }])}
              >
                + Aggiungi link
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-soft">
            <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>
              Annulla
            </Button>
            <Button type="submit">{editing ? 'Salva modifiche' : 'Aggiungi idea'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
