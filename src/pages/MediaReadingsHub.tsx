import { useEffect, useMemo, useState } from 'react';
import { useDataStore } from '@/store/dataStore';
import { useUiStore } from '@/store/uiStore';
import { EmptyState } from '@/components/ui/EmptyState';
import { compressImageFile } from '@/lib/imageUtils';
import {
  IconPlus,
  IconClose,
  IconCheck,
  IconTrash,
  IconSearch,
  IconImage,
} from '@/components/common/Icons';

export type UnifiedMediaKind = 'film' | 'serie' | 'anime' | 'libro' | 'manga';
export type UnifiedStatus = 'da_vedere' | 'da_leggere' | 'in_corso' | 'completato';

export interface UnifiedItem {
  id: string;
  source: 'media' | 'reading';
  title: string;
  kind: UnifiedMediaKind;
  status: UnifiedStatus;
  rating?: number | null;
  creator?: string | null; // Regista, Autore, Studio
  genreOrPlatform?: string | null; // es. Serie TV, Fantascienza, 2024, Crescita personale
  progressText?: string | null; // es. "Stagione 2 · Episodio 4 di 10", "166 min · Fantascienza"
  currentPage?: number | null;
  totalPages?: number | null;
  notes?: string | null;
  coverUrl?: string | null;
  themeStyle?: 'severance' | 'dune' | 'atomic' | 'frieren' | 'vagabond' | 'interstellar' | 'creative' | 'perfectdays' | 'generic';
}

interface FormState {
  title: string;
  kind: UnifiedMediaKind;
  status: UnifiedStatus;
  rating: string;
  creator: string;
  genreOrPlatform: string;
  progressText: string;
  currentPage: string;
  totalPages: string;
  notes: string;
  coverUrl: string;
}

const emptyForm: FormState = {
  title: '',
  kind: 'film',
  status: 'da_vedere',
  rating: '',
  creator: '',
  genreOrPlatform: '',
  progressText: '',
  currentPage: '',
  totalPages: '',
  notes: '',
  coverUrl: '',
};

/** Renderizza l'artwork/copertina poster in stile Figma */
function ItemArtwork({ item }: { item: UnifiedItem }) {
  const kindLabel = useMemo(() => {
    switch (item.kind) {
      case 'serie':
        return 'Serie';
      case 'film':
        return 'Film';
      case 'anime':
        return 'Anime';
      case 'libro':
        return 'Libro';
      case 'manga':
        return 'Manga';
    }
  }, [item.kind]);

  const statusPill = useMemo(() => {
    if (item.status === 'in_corso') {
      return (
        <span className="rounded-full border border-blue-500/40 bg-blue-950/80 px-2.5 py-0.5 text-[10px] font-medium text-blue-300 backdrop-blur-xs">
          In corso
        </span>
      );
    }
    if (item.status === 'completato') {
      return (
        <span className="rounded-full border border-emerald-500/40 bg-emerald-950/80 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300 backdrop-blur-xs">
          Completato
        </span>
      );
    }
    return (
      <span className="rounded-full border border-zinc-700/60 bg-zinc-900/80 px-2.5 py-0.5 text-[10px] font-medium text-zinc-300 backdrop-blur-xs">
        {item.kind === 'libro' || item.kind === 'manga' ? 'Da leggere' : 'Da vedere'}
      </span>
    );
  }, [item.status, item.kind]);

  return (
    <div className="keep-white-text relative aspect-[3/4.2] w-full overflow-hidden rounded-2xl border border-border-soft/70 shadow-lg select-none transition-transform duration-200 group-hover:scale-[1.02]">
      {/* 1. Badge Genere in alto a sinistra */}
      <div className="absolute left-3 top-3 z-10">
        <span className="rounded-md border border-white/10 bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-200 backdrop-blur-md">
          {kindLabel}
        </span>
      </div>

      {/* 2. Visual Grafico della Copertina */}
      {item.coverUrl ? (
        <div className="absolute inset-0 bg-zinc-900">
          <img
            src={item.coverUrl}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        </div>
      ) : item.themeStyle === 'severance' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#12302d] via-[#0d211f] to-[#071312] p-4 text-center">
          <span className="text-[8px] font-bold uppercase tracking-[0.25em] text-emerald-400/80">
            A SEPARATE LIFE.
          </span>
          <h4 className="mt-2 text-xl font-black uppercase tracking-[0.2em] text-emerald-200">
            SEVERANCE
          </h4>
          {/* Anelli concentrici */}
          <div className="absolute -bottom-12 h-44 w-44 rounded-full border border-emerald-500/25 pointer-events-none" />
          <div className="absolute -bottom-16 h-56 w-56 rounded-full border border-emerald-500/15 pointer-events-none" />
          <div className="absolute -bottom-20 h-68 w-68 rounded-full border border-emerald-500/10 pointer-events-none" />
        </div>
      ) : item.themeStyle === 'dune' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-[#b8662d] via-[#6e3514] to-[#1c0d06] p-4 pb-12 text-center overflow-hidden">
          {/* Sole all'orizzonte */}
          <div className="mt-8 h-12 w-12 rounded-full bg-amber-100/50 blur-[2px] shadow-[0_0_20px_rgba(251,191,36,0.5)]" />
          {/* Onde di duna e viaggiatore */}
          <div className="z-10 mt-auto">
            <h4 className="text-2xl font-black uppercase tracking-[0.25em] text-amber-100">DUNE</h4>
          </div>
          {/* Sagoma dune */}
          <div className="absolute -bottom-6 -left-6 -right-6 h-28 rounded-[100%] bg-amber-950/90 pointer-events-none" />
        </div>
      ) : item.themeStyle === 'atomic' ? (
        <div className="absolute inset-0 flex flex-col justify-between bg-[#f5f0e8] p-5 text-zinc-900 pb-12">
          <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500 text-center">
            JAMES CLEAR
          </span>
          <div className="my-auto text-center">
            <h4 className="text-2xl font-black uppercase tracking-tight text-zinc-950 leading-none">
              ATOMIC
              <br />
              HABITS
            </h4>
            {/* Griglia a punti */}
            <div className="mt-4 grid grid-cols-5 gap-1.5 opacity-30 justify-center max-w-[90px] mx-auto">
              {Array.from({ length: 15 }).map((_, i) => (
                <div key={i} className="h-1.5 w-1.5 rounded-full bg-zinc-800" />
              ))}
            </div>
          </div>
        </div>
      ) : item.themeStyle === 'frieren' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-[#7ca2c4] via-[#35654d] to-[#12241b] p-4 pb-12 text-center">
          <div className="mt-6 flex flex-col items-center">
            <div className="h-16 w-8 rounded-full border border-white/20 bg-white/10 blur-[1px]" />
          </div>
          <h4 className="z-10 text-xl font-bold uppercase tracking-[0.25em] text-white">FRIEREN</h4>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        </div>
      ) : item.themeStyle === 'vagabond' ? (
        <div className="absolute inset-0 flex flex-col justify-between bg-[#eae6de] p-4 text-zinc-900 pb-12">
          {/* Sole rosso calligrafico */}
          <div className="absolute right-6 top-16 h-10 w-10 rounded-full bg-red-700/85 shadow-sm" />
          <div className="my-auto text-center z-10">
            <div className="mx-auto h-20 w-14 border-r-2 border-zinc-700/40 opacity-40 rotate-12 mb-2" />
            <h4 className="text-xl font-black uppercase tracking-[0.2em] text-zinc-950">
              VAGABOND
            </h4>
          </div>
        </div>
      ) : item.themeStyle === 'interstellar' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-between bg-gradient-to-b from-[#0d1624] via-[#070c14] to-[#020508] p-4 pb-12 text-center overflow-hidden">
          {/* Gargantua Black hole ring */}
          <div className="relative mt-12 flex items-center justify-center">
            <div className="h-12 w-28 rounded-[100%] border-2 border-amber-300/80 shadow-[0_0_20px_rgba(251,191,36,0.6)] rotate-12" />
            <div className="absolute h-8 w-8 rounded-full bg-black border border-amber-200/50" />
          </div>
          <h4 className="z-10 text-base font-black uppercase tracking-[0.25em] text-white">
            INTERSTELLAR
          </h4>
        </div>
      ) : item.themeStyle === 'creative' ? (
        <div className="absolute inset-0 flex flex-col justify-between bg-[#f5f1eb] p-5 text-zinc-900 pb-12">
          <div>
            <h4 className="text-sm font-black uppercase tracking-[0.2em] text-zinc-950 leading-tight">
              THE
              <br />
              CREATIVE
              <br />
              ACT
            </h4>
          </div>
          {/* Cerchio Zen Ensō con punto rosso */}
          <div className="relative my-auto flex items-center justify-center">
            <div className="h-16 w-16 rounded-full border-4 border-zinc-800/80" />
            <div className="absolute h-4 w-4 rounded-full bg-red-700/90" />
          </div>
        </div>
      ) : item.themeStyle === 'perfectdays' ? (
        <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-[#9bb0be] via-[#4d606b] to-[#1a2327] p-4 text-white pb-12">
          <div className="my-auto text-left pl-2">
            <h4 className="text-base font-black uppercase tracking-[0.2em] text-white">
              PERFECT
              <br />
              DAYS
            </h4>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
        </div>
      ) : (
        /* Artwork fallback elegante */
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-slate-800 via-slate-900 to-[#090b0e] p-4 text-center">
          <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-400">
            {item.genreOrPlatform || item.kind}
          </span>
          <h4 className="mt-2 text-base font-bold uppercase tracking-wider text-white line-clamp-2">
            {item.title}
          </h4>
        </div>
      )}

      {/* 3. Badges in basso su copertina (Stato a sinistra + Voto a destra) */}
      <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between">
        {statusPill}
        <span className="flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-md">
          {item.rating != null ? (
            <>
              <span className="text-amber-400">★</span>
              <span>{item.rating.toFixed(1)}/10</span>
            </>
          ) : (
            <span className="text-zinc-500">★ —/10</span>
          )}
        </span>
      </div>
    </div>
  );
}

export function MediaReadingsHub({
  defaultTab = 'tutti',
}: {
  defaultTab?: 'tutti' | 'film_serie' | 'anime' | 'libri' | 'manga';
}) {
  const {
    media,
    readings,
    fetchMedia,
    fetchReadings,
    saveMedia,
    deleteMedia,
    saveReading,
    deleteReading,
  } = useDataStore();
  const setError = useUiStore((s) => s.setError);

  const [activeTab, setActiveTab] = useState<string>(defaultTab);
  const [statusFilter, setStatusFilter] = useState<string>('tutti');
  const [searchQuery, setSearchQuery] = useState('');

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UnifiedItem | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  useEffect(() => {
    fetchMedia().catch(() => setError('Impossibile caricare i media'));
    fetchReadings().catch(() => setError('Impossibile caricare le letture'));
  }, [fetchMedia, fetchReadings, setError]);

  // Unifica i dati reali dallo store (niente placeholder finti se vuoto)
  const unifiedItems = useMemo<UnifiedItem[]>(() => {
    const mList: UnifiedItem[] = media.map((m) => ({
      id: m.id,
      source: 'media',
      title: m.title,
      kind: m.type as UnifiedMediaKind,
      status: m.status as UnifiedStatus,
      rating: m.rating,
      creator: m.platform ? m.platform.split('·')[0].trim() : 'Regia',
      genreOrPlatform: m.platform || m.type,
      progressText: m.notes || undefined,
      notes: m.notes,
      coverUrl: m.coverUrl,
      themeStyle: 'generic',
    }));

    const rList: UnifiedItem[] = readings.map((r) => ({
      id: r.id,
      source: 'reading',
      title: r.title,
      kind: r.type as UnifiedMediaKind,
      status: r.status as UnifiedStatus,
      rating: r.rating,
      creator: r.author || 'Autore',
      genreOrPlatform: r.type === 'manga' ? 'Manga' : 'Libro',
      currentPage: r.currentPage ?? undefined,
      totalPages: r.totalPages ?? undefined,
      notes: r.notes,
      coverUrl: r.coverUrl,
      themeStyle: 'generic',
    }));

    return [...mList, ...rList];
  }, [media, readings]);

  // Filtraggio
  const filteredItems = useMemo(() => {
    return unifiedItems.filter((item) => {
      // Filtro Tab
      if (activeTab === 'film_serie') {
        if (item.kind !== 'film' && item.kind !== 'serie') return false;
      } else if (activeTab === 'anime') {
        if (item.kind !== 'anime') return false;
      } else if (activeTab === 'libri') {
        if (item.kind !== 'libro') return false;
      } else if (activeTab === 'manga') {
        if (item.kind !== 'manga') return false;
      }

      // Filtro Stato
      if (statusFilter !== 'tutti') {
        if (statusFilter === 'in_corso' && item.status !== 'in_corso') return false;
        if (statusFilter === 'completato' && item.status !== 'completato') return false;
        if (
          statusFilter === 'da_fare' &&
          item.status !== 'da_vedere' &&
          item.status !== 'da_leggere'
        ) {
          return false;
        }
      }

      // Ricerca per testo
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesCreator = item.creator?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesCreator) return false;
      }

      return true;
    });
  }, [unifiedItems, activeTab, statusFilter, searchQuery]);

  // Apertura Drawer per Nuovo o Modifica
  const openCreateDrawer = () => {
    setEditingItem(null);
    let defaultKind: UnifiedMediaKind = 'film';
    if (activeTab === 'anime') defaultKind = 'anime';
    if (activeTab === 'libri') defaultKind = 'libro';
    if (activeTab === 'manga') defaultKind = 'manga';

    setForm({
      ...emptyForm,
      kind: defaultKind,
      status: defaultKind === 'libro' || defaultKind === 'manga' ? 'da_leggere' : 'da_vedere',
      coverUrl: '',
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (item: UnifiedItem) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      kind: item.kind,
      status: item.status,
      rating: item.rating != null ? String(item.rating) : '',
      creator: item.creator || '',
      genreOrPlatform: item.genreOrPlatform || '',
      progressText: item.progressText || '',
      currentPage: item.currentPage != null ? String(item.currentPage) : '',
      totalPages: item.totalPages != null ? String(item.totalPages) : '',
      notes: item.notes || '',
      coverUrl: item.coverUrl || '',
    });
    setDrawerOpen(true);
  };

  // Salvataggio Drawer
  const handleSaveDrawer = async () => {
    if (!form.title.trim()) return;
    const ratingNum = form.rating ? parseFloat(form.rating) : null;
    const isReading = form.kind === 'libro' || form.kind === 'manga';

    if (isReading) {
      const payload = {
        id: editingItem && !editingItem.id.startsWith('figma-') ? editingItem.id : undefined,
        title: form.title.trim(),
        author: form.creator.trim() || null,
        type: form.kind as 'libro' | 'manga',
        status: form.status,
        rating: ratingNum,
        currentPage: form.currentPage ? parseInt(form.currentPage, 10) : null,
        totalPages: form.totalPages ? parseInt(form.totalPages, 10) : null,
        notes: form.notes.trim() || null,
        coverUrl: form.coverUrl.trim() || null,
      };
      await saveReading(payload);
    } else {
      const payload = {
        id: editingItem && !editingItem.id.startsWith('figma-') ? editingItem.id : undefined,
        title: form.title.trim(),
        type: form.kind as 'film' | 'serie' | 'anime',
        status: form.status,
        rating: ratingNum,
        platform:
          form.creator.trim() || form.genreOrPlatform.trim()
            ? `${form.creator.trim()} · ${form.genreOrPlatform.trim()}`
            : null,
        notes: form.progressText.trim() || form.notes.trim() || null,
        coverUrl: form.coverUrl.trim() || null,
      };
      await saveMedia(payload);
    }

    setDrawerOpen(false);
  };

  // Eliminazione
  const handleDeleteItem = async () => {
    if (!editingItem) return;
    if (!editingItem.id.startsWith('figma-')) {
      if (editingItem.source === 'media') {
        await deleteMedia(editingItem.id);
      } else {
        await deleteReading(editingItem.id);
      }
    }
    setDrawerOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* 1. HEADER SEZIONE */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Media & Letture
          </h1>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            Storie da vivere, pagine da scoprire. Tutto nel tuo spazio.
          </p>
        </div>

        <button
          onClick={openCreateDrawer}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-95"
        >
          <IconPlus className="h-4 w-4 stroke-[2.5]" />
          <span>Aggiungi titolo</span>
        </button>
      </div>

      {/* 2. TAB DI CATEGORIA & BARRA DI RICERCA */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border-soft pb-3">
        {/* Categorie Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => setActiveTab('tutti')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'tutti'
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            <span>Tutti</span>
            <span className="rounded bg-blue-600/30 px-1.5 py-0.2 text-[10px] font-mono text-blue-300">
              {unifiedItems.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('film_serie')}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'film_serie'
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            Film & Serie
          </button>
          <button
            onClick={() => setActiveTab('anime')}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'anime'
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            Anime
          </button>
          <button
            onClick={() => setActiveTab('libri')}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'libri'
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            Libri
          </button>
          <button
            onClick={() => setActiveTab('manga')}
            className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'manga'
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            Manga
          </button>
        </div>

        {/* Cerca & Dropdown Stati */}
        <div className="flex items-center gap-2.5 text-xs">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <IconSearch className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca nella libreria..."
              className="w-full rounded-lg border border-border-soft bg-surface-2 pl-9 pr-3 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-border-soft bg-surface-2 px-3 py-1.5 text-xs text-zinc-300 focus:border-blue-500 focus:outline-none"
          >
            <option value="tutti">Tutti gli stati</option>
            <option value="in_corso">In corso</option>
            <option value="da_fare">Da vedere / leggere</option>
            <option value="completato">Completati</option>
          </select>
        </div>
      </div>

      {/* 3. GRIGLIA CARD MEDIA & LETTURE (4 Colonne responsive) */}
      {filteredItems.length === 0 ? (
        <EmptyState
          title="Nessun elemento trovato"
          description="Aggiungi il tuo primo film, serie, libro o manga con il pulsante in alto."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const hasPages = item.totalPages != null && item.totalPages > 0;
            const progressPercent = hasPages
              ? Math.min(100, Math.round(((item.currentPage || 0) / item.totalPages!) * 100))
              : 0;

            return (
              <div
                key={item.id}
                onClick={() => openEditDrawer(item)}
                className="group flex flex-col justify-between cursor-pointer rounded-2xl p-2 transition-all hover:bg-surface-3/30"
              >
                {/* Visual Cover Poster */}
                <ItemArtwork item={item} />

                {/* Metadata Card sotto l'immagine */}
                <div className="mt-3 px-1 space-y-1">
                  <h3 className="text-sm font-bold text-white tracking-tight line-clamp-1 group-hover:text-blue-400 transition-colors">
                    {item.title}
                  </h3>

                  <p className="text-xs text-zinc-400 line-clamp-1">
                    {item.creator}
                    {item.genreOrPlatform ? ` · ${item.genreOrPlatform}` : ''}
                  </p>

                  {/* Avanzamento pagine (se libro) o dettagli episodio/durata */}
                  {hasPages ? (
                    <div className="pt-1 space-y-1">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all duration-300"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-500">
                        <span>
                          {item.currentPage || 0} / {item.totalPages} pagine
                        </span>
                        <span className="font-medium text-zinc-400">{progressPercent}%</span>
                      </div>
                    </div>
                  ) : item.progressText ? (
                    <p className="text-[11px] text-zinc-500 line-clamp-1">{item.progressText}</p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. FOOTER NOTE */}
      <div className="flex flex-col gap-2 pt-6 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between border-t border-border-soft/60">
        <div>{filteredItems.length} elementi mostrati · Ultima modifica</div>
        <div>Valutazioni personali. Il tuo gusto, senza algoritmi.</div>
      </div>

      {/* 5. SLIDE-OVER DRAWER (Modifica / Aggiungi) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border-soft bg-surface-2 p-6 shadow-2xl overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border-soft pb-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  {editingItem ? 'Dettagli titolo' : 'Aggiungi alla libreria'}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Gestisci stato, voto e note di questo contenuto
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-3 hover:text-white transition-colors"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            {/* Form */}
            <div className="flex-1 space-y-4 py-5 text-xs">
              {/* Titolo */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Titolo
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Es. Severance, Dune, Atomic Habits..."
                  autoFocus
                  className="w-full rounded-xl border border-border-soft bg-surface-3 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Tipologia & Stato */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Categoria
                  </label>
                  <select
                    value={form.kind}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        kind: e.target.value as UnifiedMediaKind,
                        status:
                          e.target.value === 'libro' || e.target.value === 'manga'
                            ? 'da_leggere'
                            : 'da_vedere',
                      })
                    }
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="film">Film</option>
                    <option value="serie">Serie TV</option>
                    <option value="anime">Anime</option>
                    <option value="libro">Libro</option>
                    <option value="manga">Manga</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Stato
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as UnifiedStatus })}
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="in_corso">In corso / In lettura</option>
                    <option
                      value={
                        form.kind === 'libro' || form.kind === 'manga' ? 'da_leggere' : 'da_vedere'
                      }
                    >
                      {form.kind === 'libro' || form.kind === 'manga' ? 'Da leggere' : 'Da vedere'}
                    </option>
                    <option value="completato">Completato</option>
                  </select>
                </div>
              </div>

              {/* Voto (Rating 1 - 10) */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Valutazione personale (da 1 a 10)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    max="10"
                    value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: e.target.value })}
                    placeholder="Es. 8.5"
                    className="w-28 rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  />
                  <span className="text-zinc-500 text-xs">/ 10</span>
                </div>
              </div>

              {/* Autore / Regista & Genere / Piattaforma */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Autore / Regista
                  </label>
                  <input
                    type="text"
                    value={form.creator}
                    onChange={(e) => setForm({ ...form, creator: e.target.value })}
                    placeholder="Es. Denis Villeneuve, James Clear"
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Genere / Anno
                  </label>
                  <input
                    type="text"
                    value={form.genreOrPlatform}
                    onChange={(e) => setForm({ ...form, genreOrPlatform: e.target.value })}
                    placeholder="Es. Fantascienza, 2024"
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Campi specifici per libri o media */}
              {form.kind === 'libro' || form.kind === 'manga' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Pagina corrente
                    </label>
                    <input
                      type="number"
                      value={form.currentPage}
                      onChange={(e) => setForm({ ...form, currentPage: e.target.value })}
                      placeholder="180"
                      className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                      Pagine totali
                    </label>
                    <input
                      type="number"
                      value={form.totalPages}
                      onChange={(e) => setForm({ ...form, totalPages: e.target.value })}
                      placeholder="320"
                      className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Progresso / Episodi
                  </label>
                  <input
                    type="text"
                    value={form.progressText}
                    onChange={(e) => setForm({ ...form, progressText: e.target.value })}
                    placeholder="Es. Stagione 2 · Episodio 4 di 10"
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              {/* Immagine di Copertina */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Immagine di Copertina
                </label>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 cursor-pointer rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs font-medium text-zinc-300 hover:border-blue-500/50 hover:text-white transition-colors">
                      <IconImage className="h-4 w-4 text-blue-400" />
                      <span>Carica file immagine</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const compressed = await compressImageFile(file);
                            setForm((prev) => ({ ...prev, coverUrl: compressed }));
                          }
                        }}
                      />
                    </label>

                    {form.coverUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, coverUrl: '' }))}
                        className="rounded-xl border border-red-500/30 bg-red-950/40 px-3 py-2 text-xs text-red-400 hover:bg-red-900/50 transition-colors"
                      >
                        Rimuovi copertina
                      </button>
                    )}
                  </div>

                  <input
                    type="url"
                    value={form.coverUrl}
                    onChange={(e) => setForm({ ...form, coverUrl: e.target.value })}
                    placeholder="Oppure incolla URL immagine (https://...)"
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
                  />

                  {form.coverUrl && (
                    <div className="relative mt-2 h-32 w-24 overflow-hidden rounded-xl border border-border-soft bg-zinc-900 shadow-md">
                      <img
                        src={form.coverUrl}
                        alt="Anteprima copertina"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Note personali */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Note & impressioni
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Pensieri, citazioni preferite..."
                  className="w-full rounded-xl border border-border-soft bg-surface-3 p-3 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-border-soft pt-4 flex items-center justify-between">
              {editingItem ? (
                <button
                  type="button"
                  onClick={handleDeleteItem}
                  className="flex items-center gap-1.5 rounded-xl border border-red-900/40 bg-red-950/20 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/50 transition-colors"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                  <span>Elimina</span>
                </button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-400 hover:bg-surface-3 hover:text-zinc-200 transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleSaveDrawer}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 active:scale-95 transition-all"
                >
                  <IconCheck className="h-3.5 w-3.5 stroke-[3]" />
                  <span>Salva</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
