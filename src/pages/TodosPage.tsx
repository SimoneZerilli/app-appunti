import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useDataStore } from '@/store/dataStore';
import { useUiStore } from '@/store/uiStore';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  IconCheck,
  IconPlus,
  IconGrip,
  IconDotsHorizontal,
  IconCalendar,
  IconTag,
  IconViewColumns,
  IconViewList,
  IconSun,
  IconLink,
  IconExternalLink,
  IconTrash,
  IconClose,
  IconSearch,
  IconFolder,
  IconSort,
} from '@/components/common/Icons';
import type { Task, Priorita, ListaTask, StatoTask } from '@/lib/types';

interface FormState {
  title: string;
  description: string;
  priority: Priorita;
  status: StatoTask;
  list: ListaTask;
  dueDate: string;
  projectId: string;
  tagNames: string[];
  newTagInput: string;
  links: { url: string; label: string }[];
  newLinkUrl: string;
  newLinkLabel: string;
}

const emptyForm: FormState = {
  title: '',
  description: '',
  priority: 'media',
  status: 'da_fare',
  list: 'oggi',
  dueDate: '',
  projectId: '',
  tagNames: [],
  newTagInput: '',
  links: [],
  newLinkUrl: '',
  newLinkLabel: '',
};

/** Task Card trascinabile con DnD */
function SortableTaskCardItem({
  task,
  isSelected,
  onSelect,
  onToggle,
  onStatusChange,
}: {
  task: Task;
  isSelected: boolean;
  onSelect: () => void;
  onToggle: (e: React.MouseEvent) => void;
  onStatusChange: (status: StatoTask) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const isDone = task.status === 'completata';
  const isInProgress = task.status === 'in_corso';

  // Formattazione scadenza stile Figma: "Oggi, 10:30", "Sab, 21 nov", "Senza scadenza"
  const formattedDueDate = useMemo(() => {
    if (!task.dueDate) return 'Senza scadenza';
    try {
      const d = new Date(task.dueDate);
      const isToday = d.toDateString() === new Date().toDateString();
      if (isToday) {
        return `Oggi, ${d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
      }
      return d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
    } catch {
      return task.dueDate;
    }
  }, [task.dueDate]);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group relative rounded-xl border bg-surface-2 p-3.5 transition-all duration-150 ${
        isDragging
          ? 'z-20 opacity-60 shadow-xl'
          : isSelected
          ? 'border-blue-500/80 bg-surface-2 ring-1 ring-blue-500/40 shadow-md'
          : isInProgress
          ? 'border-blue-500/40 bg-surface-2/95 ring-1 ring-blue-500/20 shadow-xs'
          : 'border-border-soft hover:border-zinc-700/80 hover:bg-surface-2/90'
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Grip drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab text-zinc-600 opacity-40 transition-opacity hover:text-zinc-300 group-hover:opacity-100 active:cursor-grabbing"
          aria-label="Trascina per riordinare"
          onClick={(e) => e.stopPropagation()}
        >
          <IconGrip className="h-4 w-4" />
        </button>

        {/* Checkbox rotonda interattiva con animazione e stato In Corso */}
        <div
          onClick={onToggle}
          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
            isDone
              ? 'border border-emerald-500 bg-emerald-500/20 text-emerald-400'
              : isInProgress
              ? 'border border-blue-500 bg-blue-500/20 text-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.4)]'
              : 'border border-zinc-600 hover:border-blue-500 hover:scale-105'
          }`}
          title={isDone ? 'Segna come non fatto' : isInProgress ? 'In corso (clicca per completare)' : 'Segna come fatto'}
        >
          {isDone ? (
            <IconCheck className="h-3 w-3 stroke-[3]" />
          ) : isInProgress ? (
            <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse" />
          ) : null}
        </div>

        {/* Contenuto Principale Card (Click apre Drawer) */}
        <div className="min-w-0 flex-1 cursor-pointer" onClick={onSelect}>
          {/* Riga Superiore: Titolo + Stato In Corso + Badge Priorità */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <h4
                className={`text-sm font-semibold leading-snug transition-all duration-200 truncate ${
                  isDone ? 'text-zinc-500 line-through opacity-60' : 'text-zinc-100'
                }`}
              >
                {task.title}
              </h4>

              {/* Indicatore interattivo 'In corso' */}
              {isInProgress && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusChange('completata');
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-blue-500/50 bg-blue-950/70 px-2 py-0.5 text-[10px] font-semibold text-blue-300 hover:bg-blue-900/60 transition-colors shadow-xs"
                  title="In corso. Clicca per segnare completata"
                >
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-blue-500"></span>
                  </span>
                  <span>In corso</span>
                </button>
              )}

              {/* Quick button per avviare 'In corso' da 'da_fare' */}
              {!isDone && !isInProgress && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusChange('in_corso');
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex shrink-0 items-center gap-1 rounded-full border border-border-soft bg-surface-3 px-1.5 py-0.5 text-[10px] text-zinc-400 hover:border-blue-500/50 hover:text-blue-300"
                  title="Metti questa attività 'In corso'"
                >
                  <span>▶ In corso</span>
                </button>
              )}
            </div>

            {/* Pillola Priorità */}
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium flex items-center gap-1 ${
                task.priority === 'alta'
                  ? 'border border-red-800/40 bg-red-950/70 text-red-400'
                  : task.priority === 'media'
                  ? 'border border-amber-800/40 bg-amber-950/70 text-amber-300'
                  : 'border border-zinc-700/50 bg-zinc-800 text-zinc-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  task.priority === 'alta'
                    ? 'bg-red-400'
                    : task.priority === 'media'
                    ? 'bg-amber-400'
                    : 'bg-zinc-400'
                }`}
              />
              <span className="capitalize">{task.priority}</span>
            </span>
          </div>

          {/* Descrizione breve */}
          {task.description && (
            <p className="mt-1 text-xs text-zinc-400 line-clamp-1">{task.description}</p>
          )}

          {/* Riga Inferiore: Tag, Progetto, Link e Scadenza */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Tags */}
              {task.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-md border border-border-soft bg-surface-3/80 px-2 py-0.5 text-[10px] text-zinc-300"
                >
                  {tag.name}
                </span>
              ))}

              {/* Progetto */}
              {task.project && (
                <span className="flex items-center gap-1 rounded-md border border-border-soft bg-surface-3/80 px-2 py-0.5 text-[10px] text-zinc-300">
                  <IconFolder className="h-3 w-3 text-zinc-400" />
                  <span>{task.project.name}</span>
                </span>
              )}

              {/* Link esterni */}
              {task.links.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 rounded-md border border-border-soft bg-surface-3/80 px-2 py-0.5 text-[10px] text-zinc-300 hover:text-blue-400 hover:border-blue-500/40 transition-colors"
                >
                  <IconLink className="h-3 w-3 text-zinc-400" />
                  <span>{link.label || 'Link'}</span>
                </a>
              ))}
            </div>

            {/* Scadenza con orologio */}
            <div className="flex items-center gap-1 text-[11px] text-zinc-500">
              <IconCalendar className="h-3 w-3 text-zinc-500" />
              <span>{formattedDueDate}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TodosPage() {
  const {
    tasks,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    reorderTasks,
    projects,
    fetchProjects,
  } = useDataStore();
  const setError = useUiStore((s) => s.setError);

  // Stato UI Vista
  const [activeTab, setActiveTab] = useState<'oggi' | 'backlog' | 'completate'>('oggi');
  const [isDoubleView, setIsDoubleView] = useState(true);

  // Filtri & Ordinamento
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [filtroProgetto, setFiltroProgetto] = useState('tutti');
  const [filtroPriorita, setFiltroPriorita] = useState('tutte');
  const [filtroStato, setFiltroStato] = useState('tutti');
  const [sortBy, setSortBy] = useState<'manuale' | 'scadenza_asc' | 'scadenza_desc' | 'priorita'>('manuale');

  // Input per inline quick-create in testa a ciascuna colonna
  const [quickTitleOggi, setQuickTitleOggi] = useState('');
  const [quickTitleBacklog, setQuickTitleBacklog] = useState('');

  // Accordion per task completate in Oggi
  const [showCompletedOggi, setShowCompletedOggi] = useState(false);

  // Drawer Slide-Over (Modifica / Creazione)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useEffect(() => {
    fetchTasks().catch(() => setError('Impossibile caricare i task'));
    fetchProjects().catch(() => {});
  }, [fetchTasks, fetchProjects, setError]);

  // Lista di lavoro reale dal database
  const allTasks = useMemo(() => {
    return tasks;
  }, [tasks]);

  // Tag unici
  const allTags = useMemo(() => {
    const set = new Set<string>();
    allTasks.forEach((t) => t.tags.forEach((tag) => set.add(tag.name)));
    return Array.from(set).sort();
  }, [allTasks]);

  // Ordinamento flessibile per data scadenza, priorità o ordine manuale
  const sortList = (items: Task[]) => {
    if (sortBy === 'manuale') {
      return [...items].sort((a, b) => a.order - b.order);
    }
    return [...items].sort((a, b) => {
      if (sortBy === 'scadenza_asc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (sortBy === 'scadenza_desc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
      }
      if (sortBy === 'priorita') {
        const pWeights: Record<string, number> = { alta: 3, media: 2, bassa: 1 };
        return (pWeights[b.priority] || 0) - (pWeights[a.priority] || 0);
      }
      return 0;
    });
  };

  // Filtro globale
  const filterList = (list: Task[]) => {
    return list.filter((t) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesDesc = t.description?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc) return false;
      }
      if (selectedTag && !t.tags.some((tag) => tag.name === selectedTag)) return false;
      if (filtroPriorita !== 'tutte' && t.priority !== filtroPriorita) return false;
      if (filtroStato !== 'tutti' && t.status !== filtroStato) return false;
      if (filtroProgetto !== 'tutti') {
        const pId = t.projectId || t.project?.id;
        if (filtroProgetto === 'senza' && pId) return false;
        if (filtroProgetto !== 'senza' && pId !== filtroProgetto) return false;
      }
      return true;
    });
  };

  // Liste suddivise con ordinamento applicato
  const oggiActiveTasks = useMemo(() => {
    return sortList(filterList(allTasks.filter((t) => t.list === 'oggi' && t.status !== 'completata')));
  }, [allTasks, searchQuery, selectedTag, filtroPriorita, filtroStato, filtroProgetto, sortBy]);

  const oggiCompletedTasks = useMemo(() => {
    return sortList(filterList(allTasks.filter((t) => t.list === 'oggi' && t.status === 'completata')));
  }, [allTasks, searchQuery, selectedTag, filtroPriorita, filtroStato, filtroProgetto, sortBy]);

  const backlogActiveTasks = useMemo(() => {
    return sortList(filterList(allTasks.filter((t) => t.list === 'backlog' && t.status !== 'completata')));
  }, [allTasks, searchQuery, selectedTag, filtroPriorita, filtroStato, filtroProgetto, sortBy]);

  const allCompletedTasks = useMemo(() => {
    return sortList(filterList(allTasks.filter((t) => t.status === 'completata')));
  }, [allTasks, searchQuery, selectedTag, filtroPriorita, filtroStato, filtroProgetto, sortBy]);

  // Conteggi totali per tab (escludono o mostrano coerentemente attivi vs completate)
  const totalOggiCount = allTasks.filter((t) => t.list === 'oggi' && t.status !== 'completata').length;
  const totalBacklogCount = allTasks.filter((t) => t.list === 'backlog' && t.status !== 'completata').length;
  const totalCompletedCount = allTasks.filter((t) => t.status === 'completata').length;

  // Toggle rapido completamento task
  const handleToggleTask = async (task: Task) => {
    const nextStatus: StatoTask = task.status === 'completata' ? 'da_fare' : 'completata';
    await updateTask(task.id, {
      status: nextStatus,
      completedAt: nextStatus === 'completata' ? new Date().toISOString() : null,
    });
  };

  // Cambio esplicito di stato (da_fare / in_corso / completata)
  const handleStatusChange = async (task: Task, nextStatus: StatoTask) => {
    await updateTask(task.id, {
      status: nextStatus,
      completedAt: nextStatus === 'completata' ? new Date().toISOString() : null,
    });
  };

  // Quick inline creation
  const handleQuickCreate = async (list: ListaTask, title: string) => {
    if (!title.trim()) return;
    await createTask({
      title: title.trim(),
      priority: 'media',
      status: 'da_fare',
      list,
      dueDate: list === 'oggi' ? new Date().toISOString() : null,
    });
    if (list === 'oggi') setQuickTitleOggi('');
    else setQuickTitleBacklog('');
  };

  // Apertura Drawer Creazione / Modifica
  const openCreateDrawer = () => {
    setEditingTask(null);
    setForm({
      ...emptyForm,
      status: 'da_fare',
      list: activeTab === 'backlog' ? 'backlog' : 'oggi',
      dueDate: new Date().toISOString().slice(0, 16),
    });
    setDrawerOpen(true);
  };

  const openEditDrawer = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      status: task.status,
      list: task.list,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '',
      projectId: task.projectId || task.project?.id || '',
      tagNames: task.tags.map((t) => t.name),
      newTagInput: '',
      links: task.links.map((l) => ({ url: l.url, label: l.label ?? '' })),
      newLinkUrl: '',
      newLinkLabel: '',
    });
    setDrawerOpen(true);
  };

  // Salvataggio Drawer
  const handleSaveDrawer = async () => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      status: form.status,
      list: form.list,
      dueDate: form.dueDate && !isNaN(new Date(form.dueDate).getTime()) ? new Date(form.dueDate).toISOString() : null,
      projectId: form.projectId || null,
      tagNames: form.tagNames,
      links: form.links.filter((l) => l.url.trim()),
    };

    if (editingTask && !editingTask.id.startsWith('mock-')) {
      await updateTask(editingTask.id, payload);
    } else {
      await createTask(payload);
    }
    setDrawerOpen(false);
  };

  // Eliminazione
  const handleDeleteTask = async () => {
    if (!editingTask) return;
    if (!editingTask.id.startsWith('mock-')) {
      await deleteTask(editingTask.id);
    }
    setDrawerOpen(false);
  };

  // Riordino DnD
  const onDragEnd = (listItems: Task[]) => (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = listItems.map((t) => t.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    reorderTasks(arrayMove(ids, from, to));
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* 1. HEADER PAGINA TO-DO */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            To-Do & Attività
          </h1>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            Metti in ordine i pensieri. Fai spazio a ciò che conta.
          </p>
        </div>

        <button
          onClick={openCreateDrawer}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-95"
        >
          <IconPlus className="h-4 w-4 stroke-[2.5]" />
          <span>Nuova Task</span>
        </button>
      </div>

      {/* 2. TAB DI NAVIGAZIONE E SELETTORE VISTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border-soft pb-3">
        {/* Tab switcher */}
        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => {
              setActiveTab('oggi');
              setIsDoubleView(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'oggi' && !isDoubleView
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            <span>Oggi</span>
            <span className="rounded bg-blue-600/30 px-1.5 py-0.2 text-[10px] font-mono text-blue-300">
              {totalOggiCount}
            </span>
          </button>
          <button
            onClick={() => {
              setActiveTab('backlog');
              setIsDoubleView(false);
            }}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'backlog' && !isDoubleView
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            <span>Backlog</span>
            <span className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400">
              {totalBacklogCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('completate')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-all ${
              activeTab === 'completate'
                ? 'bg-surface-3 text-white border border-border-soft shadow-xs'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/50'
            }`}
          >
            <span>Completate</span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.2 text-[10px] font-mono text-emerald-400">
              {totalCompletedCount}
            </span>
          </button>
        </div>

        {/* Toggle Vista Doppia */}
        <div className="flex items-center gap-3 text-xs text-zinc-400">
          <span className="hidden sm:inline">Vista doppia</span>
          <div className="flex items-center rounded-lg border border-border-soft bg-surface-3/80 p-0.5">
            <button
              onClick={() => {
                if (activeTab === 'completate') setActiveTab('oggi');
                setIsDoubleView(true);
              }}
              className={`rounded p-1 transition-colors ${
                isDoubleView && activeTab !== 'completate'
                  ? 'bg-surface-2 text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Vista affiancata a due colonne"
            >
              <IconViewColumns className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setIsDoubleView(false)}
              className={`rounded p-1 transition-colors ${
                !isDoubleView || activeTab === 'completate'
                  ? 'bg-surface-2 text-white shadow-xs'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Vista a colonna singola"
            >
              <IconViewList className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. BARRA DI RICERCA & FILTRI RAPIDI */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {/* Campo Cerca con scorciatoia / */}
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <IconSearch className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cerca un'attività..."
            className="w-full rounded-lg border border-border-soft bg-surface-2 pl-9 pr-7 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
          />
          <kbd className="absolute right-2.5 top-2 rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-500 border border-border-soft">
            /
          </kbd>
        </div>

        {/* Tag chips rapidi */}
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-[11px] text-zinc-500 pl-1">
            <IconTag className="h-3 w-3" />
            <span>Tag</span>
          </span>
          {allTags.slice(0, 3).map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                selectedTag === tag
                  ? 'border-blue-500/60 bg-blue-950/60 text-blue-300'
                  : 'border-border-soft bg-surface-3/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
              }`}
            >
              {tag}
            </button>
          ))}
          {allTags.length > 3 && (
            <span className="rounded-md border border-border-soft bg-surface-3/70 px-1.5 py-1 text-[10px] text-zinc-500">
              +{allTags.length - 3}
            </span>
          )}
        </div>

        {/* Dropdown Filtro Progetto */}
        <select
          value={filtroProgetto}
          onChange={(e) => setFiltroProgetto(e.target.value)}
          className="rounded-lg border border-border-soft bg-surface-2 px-2.5 py-1.5 text-xs text-zinc-300 focus:border-blue-500 focus:outline-none"
        >
          <option value="tutti">Tutti i progetti</option>
          <option value="senza">Senza progetto</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        {/* Dropdown Filtro Priorità */}
        <select
          value={filtroPriorita}
          onChange={(e) => setFiltroPriorita(e.target.value)}
          className="rounded-lg border border-border-soft bg-surface-2 px-2.5 py-1.5 text-xs text-zinc-300 focus:border-blue-500 focus:outline-none"
        >
          <option value="tutte">Priorità</option>
          <option value="alta">Alta</option>
          <option value="media">Media</option>
          <option value="bassa">Bassa</option>
        </select>

        {/* Dropdown Filtro Stato */}
        <select
          value={filtroStato}
          onChange={(e) => setFiltroStato(e.target.value)}
          className="rounded-lg border border-border-soft bg-surface-2 px-2.5 py-1.5 text-xs text-zinc-300 focus:border-blue-500 focus:outline-none"
        >
          <option value="tutti">Tutti gli stati</option>
          <option value="da_fare">Da fare</option>
          <option value="in_corso">In corso</option>
          <option value="completata">Completata</option>
        </select>

        {/* Dropdown Ordinamento (anche per data di scadenza) */}
        <div className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-2 px-2 py-1 text-xs text-zinc-300">
          <IconSort className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-transparent text-xs text-zinc-300 focus:outline-none cursor-pointer"
          >
            <option value="manuale">Ordine: Manuale (trascina)</option>
            <option value="scadenza_asc">Scadenza: più vicina</option>
            <option value="scadenza_desc">Scadenza: più lontana</option>
            <option value="priorita">Priorità: Alta → Bassa</option>
          </select>
        </div>
      </div>

      {/* 4. LAYOUT COLONNE (OGGI vs BACKLOG oppure COMPLETATE) */}
      {activeTab === 'completate' ? (
        <section className="mx-auto max-w-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <h3 className="text-sm font-semibold text-white">Tutte le attività completate</h3>
              <span className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400 border border-border-soft">
                {allCompletedTasks.length}
              </span>
            </div>
          </div>

          {allCompletedTasks.length === 0 ? (
            <EmptyState
              title="Nessuna attività completata"
              description="Le task che completerai da Oggi o Backlog appariranno qui."
            />
          ) : (
            <div className="divide-y divide-border-soft/60 rounded-xl border border-border-soft bg-surface-2">
              {allCompletedTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => openEditDrawer(t)}
                  className="flex items-center justify-between gap-3 p-3.5 text-xs cursor-pointer hover:bg-surface-3/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleTask(t);
                      }}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-500 bg-emerald-500/20 text-emerald-400"
                      title="Segna come da fare"
                    >
                      <IconCheck className="h-3 w-3" />
                    </button>
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-400 line-through truncate">{t.title}</p>
                      <p className="text-[11px] text-zinc-500">
                        {t.list === 'oggi' ? 'Oggi' : 'Backlog'}
                        {t.project?.name ? ` · ${t.project.name}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                    Completata
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
      <div
        className={`grid gap-6 ${
          isDoubleView ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'
        }`}
      >
        {/* ===== COLONNA 1: IN PROGRAMMA PER OGGI ===== */}
        {(isDoubleView || activeTab === 'oggi') && (
          <section className="space-y-3">
            {/* Intestazione Colonna Oggi */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                <h3 className="text-sm font-semibold text-white">In programma per Oggi</h3>
                <span className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400 border border-border-soft">
                  {oggiActiveTasks.length}
                </span>
              </div>
              <button
                className="rounded p-1 text-zinc-500 hover:text-zinc-300 hover:bg-surface-3 transition-colors"
                title="Opzioni colonna"
              >
                <IconDotsHorizontal className="h-4 w-4" />
              </button>
            </div>

            {/* Inline Quick Creator per Oggi */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickCreate('oggi', quickTitleOggi);
              }}
              className="flex items-center rounded-xl border border-border-soft bg-surface-2 px-3 py-2 text-xs transition-all focus-within:border-blue-500/80 focus-within:ring-1 focus-within:ring-blue-500/30"
            >
              <IconPlus className="h-3.5 w-3.5 text-zinc-500 mr-2 shrink-0" />
              <input
                type="text"
                value={quickTitleOggi}
                onChange={(e) => setQuickTitleOggi(e.target.value)}
                placeholder="Scrivi un'attività e premi Invio..."
                className="w-full bg-transparent text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none"
              />
              <kbd className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-500 border border-border-soft">
                ↵
              </kbd>
            </form>

            {/* Lista Task Oggi con DnD */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd(oggiActiveTasks)}
            >
              <SortableContext
                items={oggiActiveTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {oggiActiveTasks.length === 0 ? (
                    <EmptyState
                      title="Nessun task per oggi"
                      description="Tutto completato o trascina qui un task dal backlog."
                    />
                  ) : (
                    oggiActiveTasks.map((t) => (
                      <SortableTaskCardItem
                        key={t.id}
                        task={t}
                        isSelected={editingTask?.id === t.id}
                        onSelect={() => openEditDrawer(t)}
                        onToggle={(e) => {
                          e.stopPropagation();
                          handleToggleTask(t);
                        }}
                        onStatusChange={(status) => handleStatusChange(t, status)}
                      />
                    ))
                  )}
                </div>
              </SortableContext>
            </DndContext>

            {/* Accordion delle Task Completate oggi */}
            {oggiCompletedTasks.length > 0 && (
              <div className="mt-4 rounded-xl border border-border-soft/60 bg-surface-2/60 overflow-hidden text-xs">
                <button
                  onClick={() => setShowCompletedOggi(!showCompletedOggi)}
                  className="flex w-full items-center justify-between p-3 text-zinc-400 hover:text-zinc-200 hover:bg-surface-3/40 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500">{showCompletedOggi ? '⌵' : '›'}</span>
                    <IconCheck className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Completate oggi</span>
                    <span className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400">
                      {oggiCompletedTasks.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                    <span>
                      {oggiCompletedTasks.length} di{' '}
                      {oggiActiveTasks.length + oggiCompletedTasks.length} · Un buon inizio
                    </span>
                    <div className="h-1.5 w-12 overflow-hidden rounded-full bg-surface-3">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${
                            (oggiCompletedTasks.length /
                              (oggiActiveTasks.length + oggiCompletedTasks.length)) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </button>

                {showCompletedOggi && (
                  <div className="divide-y divide-border-soft/40 px-3 pb-2">
                    {oggiCompletedTasks.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => openEditDrawer(t)}
                        className="flex items-center justify-between py-2 text-xs text-zinc-500 cursor-pointer hover:text-zinc-300"
                      >
                        <div className="flex items-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleTask(t);
                            }}
                            className="flex h-4 w-4 items-center justify-center rounded-full border border-emerald-500 bg-emerald-500/20 text-emerald-400"
                          >
                            <IconCheck className="h-3 w-3" />
                          </button>
                          <span className="line-through">{t.title}</span>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-600">Completata</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Aiuto colonna */}
            <p className="flex items-center gap-1.5 text-[11px] text-zinc-500 pt-1">
              <IconGrip className="h-3 w-3" />
              <span>Trascina le attività per cambiare ordine.</span>
            </p>
          </section>
        )}

        {/* ===== COLONNA 2: BACKLOG & PROSSIMAMENTE ===== */}
        {(isDoubleView || activeTab === 'backlog') && (
          <section className="space-y-3">
            {/* Intestazione Colonna Backlog */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-zinc-500"></span>
                <h3 className="text-sm font-semibold text-white">Backlog & Prossimamente</h3>
                <span className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-400 border border-border-soft">
                  {backlogActiveTasks.length}
                </span>
              </div>
              <button
                className="rounded p-1 text-zinc-500 hover:text-zinc-300 hover:bg-surface-3 transition-colors"
                title="Opzioni colonna"
              >
                <IconDotsHorizontal className="h-4 w-4" />
              </button>
            </div>

            {/* Inline Quick Creator per Backlog */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleQuickCreate('backlog', quickTitleBacklog);
              }}
              className="flex items-center rounded-xl border border-border-soft bg-surface-2 px-3 py-2 text-xs transition-all focus-within:border-blue-500/80 focus-within:ring-1 focus-within:ring-blue-500/30"
            >
              <IconPlus className="h-3.5 w-3.5 text-zinc-500 mr-2 shrink-0" />
              <input
                type="text"
                value={quickTitleBacklog}
                onChange={(e) => setQuickTitleBacklog(e.target.value)}
                placeholder="Scrivi un'attività e premi Invio..."
                className="w-full bg-transparent text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none"
              />
              <kbd className="rounded bg-surface-3 px-1.5 py-0.2 text-[10px] font-mono text-zinc-500 border border-border-soft">
                ↵
              </kbd>
            </form>

            {/* Lista Task Backlog con DnD */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd(backlogActiveTasks)}
            >
              <SortableContext
                items={backlogActiveTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="space-y-2">
                  {backlogActiveTasks.length === 0 ? (
                    <EmptyState
                      title="Backlog vuoto"
                      description="Aggiungi qui attività future o a bassa priorità."
                    />
                  ) : (
                    backlogActiveTasks.map((t) => (
                      <SortableTaskCardItem
                        key={t.id}
                        task={t}
                        isSelected={editingTask?.id === t.id}
                        onSelect={() => openEditDrawer(t)}
                        onToggle={(e) => {
                          e.stopPropagation();
                          handleToggleTask(t);
                        }}
                        onStatusChange={(status) => handleStatusChange(t, status)}
                      />
                    ))
                  )}
                </div>
              </SortableContext>
            </DndContext>

            {/* Helper colonna Backlog */}
            <p className="text-[11px] text-zinc-500 pt-1 leading-relaxed">
              Non tutto deve essere fatto oggi. Sposta in Oggi quando è il momento.
            </p>
          </section>
        )}
      </div>
      )}

      {/* 5. FOOTER SHORTCUTS HELPER */}
      <div className="flex items-center justify-between border-t border-border-soft/60 pt-4 text-[11px] text-zinc-500">
        <div>MyLife Hub · Focus & Produttività</div>
        <div className="flex items-center gap-2">
          <span>Invio per creare</span>
          <span>·</span>
          <span>Esc per annullare</span>
        </div>
      </div>

      {/* 6. SLIDE-OVER DRAWER (Modifica / Creazione Attività) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop con blur */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Pannello Slide-Over Destro */}
          <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border-soft bg-surface-2 p-6 shadow-2xl overflow-y-auto">
            {/* Header Drawer */}
            <div className="flex items-center justify-between border-b border-border-soft pb-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  {editingTask ? 'Modifica attività' : 'Nuova attività'}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  {editingTask ? `TASK-${editingTask.id.slice(-3).toUpperCase()} · Il tuo prossimo passo` : 'Aggiungi una nuova attività al tuo hub'}
                </p>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-3 hover:text-white transition-colors"
                title="Chiudi"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            {/* Form Drawer */}
            <div className="flex-1 space-y-5 py-5 text-xs">
              {/* Titolo */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Titolo
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Titolo attività..."
                  autoFocus
                  className="w-full rounded-xl border border-border-soft bg-surface-3 px-3.5 py-2.5 text-sm font-semibold text-white placeholder-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                />
              </div>

              {/* Descrizione con toolbar Markdown */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Descrizione
                  </label>
                  <span className="text-[10px] text-zinc-500">Markdown supportato</span>
                </div>

                <div className="rounded-xl border border-border-soft bg-surface-3 overflow-hidden focus-within:border-blue-500/80">
                  {/* Toolbar */}
                  <div className="flex items-center gap-1 border-b border-border-soft/60 bg-surface-2/60 px-3 py-1.5 text-zinc-400 text-xs">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, description: form.description + '**grassetto**' })}
                      className="px-1.5 py-0.5 rounded hover:bg-surface-3 hover:text-white font-bold"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, description: form.description + '*corsivo*' })}
                      className="px-1.5 py-0.5 rounded hover:bg-surface-3 hover:text-white italic"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, description: form.description + '\n- ' })}
                      className="px-1.5 py-0.5 rounded hover:bg-surface-3 hover:text-white"
                    >
                      ≡
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, description: form.description + ' [link](url)' })}
                      className="px-1.5 py-0.5 rounded hover:bg-surface-3 hover:text-white"
                    >
                      🔗
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Ultimi dettagli, note o checklist..."
                    className="w-full bg-transparent p-3 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Lista (Oggi vs Backlog) */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Lista
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, list: 'oggi' })}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 font-medium transition-all ${
                      form.list === 'oggi'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'border border-border-soft bg-surface-3 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                  >
                    <IconSun className="h-4 w-4" />
                    <span>Oggi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, list: 'backlog' })}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 font-medium transition-all ${
                      form.list === 'backlog'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'border border-border-soft bg-surface-3 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                    }`}
                  >
                    <span>Backlog</span>
                  </button>
                </div>
              </div>

              {/* Stato dell'attività (Da fare / In corso / Completata) */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Stato dell'attività
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, status: 'da_fare' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-all ${
                      form.status === 'da_fare'
                        ? 'border-zinc-500 bg-surface-3 text-white ring-1 ring-zinc-500/50 shadow-xs'
                        : 'border-border-soft bg-surface-3/50 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full border border-zinc-500" />
                    <span>Da fare</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, status: 'in_corso' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-all ${
                      form.status === 'in_corso'
                        ? 'border-blue-500 bg-blue-950/70 text-blue-300 ring-1 ring-blue-500/50 shadow-md shadow-blue-500/20'
                        : 'border-border-soft bg-surface-3/50 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-500"></span>
                    </span>
                    <span>In corso</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, status: 'completata' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-all ${
                      form.status === 'completata'
                        ? 'border-emerald-500 bg-emerald-950/70 text-emerald-300 ring-1 ring-emerald-500/50 shadow-xs'
                        : 'border-border-soft bg-surface-3/50 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <IconCheck className="h-3.5 w-3.5 text-emerald-400 stroke-[2.5]" />
                    <span>Completata</span>
                  </button>
                </div>
              </div>

              {/* Priorità (Alta / Media / Bassa) */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Priorità
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, priority: 'alta' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-all ${
                      form.priority === 'alta'
                        ? 'border-red-500/70 bg-red-950/50 text-red-300 ring-1 ring-red-500/30'
                        : 'border-border-soft bg-surface-3 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-red-400" />
                    <span>Alta</span>
                    {form.priority === 'alta' && <IconCheck className="h-3 w-3 ml-1" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, priority: 'media' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-all ${
                      form.priority === 'media'
                        ? 'border-amber-500/70 bg-amber-950/50 text-amber-300 ring-1 ring-amber-500/30'
                        : 'border-border-soft bg-surface-3 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    <span>Media</span>
                    {form.priority === 'media' && <IconCheck className="h-3 w-3 ml-1" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, priority: 'bassa' })}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium transition-all ${
                      form.priority === 'bassa'
                        ? 'border-zinc-500/70 bg-zinc-800 text-zinc-200 ring-1 ring-zinc-500/30'
                        : 'border-border-soft bg-surface-3 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-zinc-400" />
                    <span>Bassa</span>
                    {form.priority === 'bassa' && <IconCheck className="h-3 w-3 ml-1" />}
                  </button>
                </div>
              </div>

              {/* Progetto e Scadenza */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Progetto
                  </label>
                  <select
                    value={form.projectId}
                    onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Nessun progetto</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Scadenza
                  </label>
                  <input
                    type="datetime-local"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3 py-2 text-xs text-zinc-200 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Tag */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Tag
                </label>
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border-soft bg-surface-3 p-2">
                  {form.tagNames.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1 text-[11px] text-zinc-300"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({ ...form, tagNames: form.tagNames.filter((t) => t !== tag) })
                        }
                        className="text-zinc-500 hover:text-white"
                      >
                        <IconClose className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={form.newTagInput}
                      onChange={(e) => setForm({ ...form, newTagInput: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = form.newTagInput.trim();
                          if (val && !form.tagNames.includes(val)) {
                            setForm({
                              ...form,
                              tagNames: [...form.tagNames, val],
                              newTagInput: '',
                            });
                          }
                        }
                      }}
                      placeholder="+ Aggiungi tag (premi Invio)"
                      className="bg-transparent px-1 py-0.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none min-w-[120px]"
                    />
                  </div>
                </div>
              </div>

              {/* Link Esterni */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    Link esterni
                  </label>
                  <span className="text-[10px] text-zinc-500">{form.links.length} link</span>
                </div>

                {/* Lista link correnti */}
                <div className="space-y-1.5 mb-2">
                  {form.links.map((link, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-border-soft bg-surface-3/80 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <IconLink className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                        <span className="font-medium text-zinc-200 truncate">{link.label || link.url}</span>
                        <span className="text-[10px] text-zinc-500 truncate max-w-[150px]">{link.url}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded p-1 text-zinc-400 hover:text-white"
                          title="Apri link"
                        >
                          <IconExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setForm({ ...form, links: form.links.filter((_, i) => i !== idx) })
                          }
                          className="rounded p-1 text-zinc-400 hover:text-red-400"
                          title="Rimuovi"
                        >
                          <IconClose className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Input aggiunta nuovo link */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.newLinkUrl}
                    onChange={(e) => setForm({ ...form, newLinkUrl: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 rounded-lg border border-border-soft bg-surface-3 px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={form.newLinkLabel}
                    onChange={(e) => setForm({ ...form, newLinkLabel: e.target.value })}
                    placeholder="Etichetta"
                    className="w-28 rounded-lg border border-border-soft bg-surface-3 px-2.5 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (form.newLinkUrl.trim()) {
                        setForm({
                          ...form,
                          links: [
                            ...form.links,
                            { url: form.newLinkUrl.trim(), label: form.newLinkLabel.trim() },
                          ],
                          newLinkUrl: '',
                          newLinkLabel: '',
                        });
                      }
                    }}
                    className="rounded-lg border border-border-soft bg-surface-3 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white hover:border-zinc-600"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Drawer */}
            <div className="border-t border-border-soft pt-4">
              <p className="text-[10px] text-zinc-500 mb-3">
                Le modifiche verranno salvate con Salva.
              </p>
              <div className="flex items-center justify-between">
                {editingTask ? (
                  <button
                    type="button"
                    onClick={handleDeleteTask}
                    className="flex items-center gap-1.5 rounded-xl border border-red-900/40 bg-red-950/20 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/50 hover:border-red-800 transition-colors"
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
        </div>
      )}
    </div>
  );
}
