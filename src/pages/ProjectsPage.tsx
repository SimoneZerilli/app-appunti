import { useEffect, useState } from 'react';
import { useDataStore } from '@/store/dataStore';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Label } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { LinkList } from '@/components/common/LinkList';
import type { ProjectItem, LinkInput, Task } from '@/lib/types';

const STATI = ['idea', 'in_corso', 'in_pausa', 'completato', 'abbandonato'] as const;

const ETICHETTA_STATO: Record<string, string> = {
  idea: 'Idea',
  in_corso: 'In corso',
  in_pausa: 'In pausa',
  completato: 'Completato',
  abbandonato: 'Abbandonato',
};

const COLORE_STATO: Record<string, string> = {
  idea: 'bg-zinc-700/60 text-zinc-300 border-zinc-600',
  in_corso: 'bg-blue-950/60 text-blue-300 border-blue-800/50',
  in_pausa: 'bg-amber-950/60 text-amber-300 border-amber-800/50',
  completato: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/50',
  abbandonato: 'bg-zinc-800 text-zinc-500 border-zinc-700',
};

/** Pagina Progetti: gestione progetti, avanzamento con task collegati, link e note. */
export function ProjectsPage() {
  const { projects, fetchProjects, saveProject, deleteProject, createTask, updateTask } =
    useDataStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [nome, setNome] = useState('');
  const [descrizione, setDescrizione] = useState('');
  const [stato, setStato] = useState<string>('idea');
  const [scadenza, setScadenza] = useState('');
  const [note, setNote] = useState('');
  const [links, setLinks] = useState<LinkInput[]>([]);

  // Filtri & ricerca
  const [filtroStato, setFiltroStato] = useState('tutti');
  const [ricerca, setRicerca] = useState('');

  // Aggiunta rapida task a un progetto specifico
  const [activeProjectIdForTask, setActiveProjectIdForTask] = useState<string | null>(null);
  const [newQuickTaskTitle, setNewQuickTaskTitle] = useState('');

  useEffect(() => {
    fetchProjects().catch(() => {});
  }, [fetchProjects]);

  const apriModale = (p?: ProjectItem) => {
    setEditing(p ?? null);
    setNome(p?.name ?? '');
    setDescrizione(p?.description ?? '');
    setStato(p?.status ?? 'idea');
    setScadenza(p?.dueDate ? p.dueDate.slice(0, 10) : '');
    setNote(p?.notes ?? '');
    setLinks(p?.links?.map((l) => ({ url: l.url, label: l.label ?? '' })) ?? []);
    setModalOpen(true);
  };

  const salva = async () => {
    if (!nome.trim()) return;
    await saveProject({
      id: editing?.id,
      name: nome.trim(),
      description: descrizione.trim() || null,
      status: stato,
      dueDate: scadenza ? new Date(`${scadenza}T12:00:00.000Z`).toISOString() : null,
      notes: note.trim() || null,
      links: links.filter((l) => l.url.trim()),
    });
    setModalOpen(false);
  };

  const handleAggiungiTaskAProgetto = async (projectId: string) => {
    if (!newQuickTaskTitle.trim()) return;
    await createTask({
      title: newQuickTaskTitle.trim(),
      projectId,
      priority: 'media',
      list: 'oggi',
      status: 'da_fare',
      tagNames: [],
      links: [],
    });
    setNewQuickTaskTitle('');
    setActiveProjectIdForTask(null);
    await fetchProjects();
  };

  const handleToggleTaskStatus = async (task: Task) => {
    const newStatus = task.status === 'completata' ? 'da_fare' : 'completata';
    await updateTask(task.id, {
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: newStatus,
      list: task.list,
      dueDate: task.dueDate,
      projectId: task.projectId,
    });
    await fetchProjects();
  };

  const filtrati = projects.filter((p) => {
    if (filtroStato !== 'tutti' && p.status !== filtroStato) return false;
    const q = ricerca.toLowerCase().trim();
    if (q) {
      const matchName = p.name.toLowerCase().includes(q);
      const matchDesc = p.description ? p.description.toLowerCase().includes(q) : false;
      const matchNotes = p.notes ? p.notes.toLowerCase().includes(q) : false;
      if (!matchName && !matchDesc && !matchNotes) return false;
    }
    return true;
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Progetti & Obiettivi</h2>
          <p className="text-xs text-zinc-400">Coordina le tue attività e tieni traccia del progresso</p>
        </div>
        <Button onClick={() => apriModale()}>+ Nuovo progetto</Button>
      </div>

      {/* Filtri & Ricerca */}
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={ricerca}
          onChange={(e) => setRicerca(e.target.value)}
          placeholder="Cerca progetto per nome, descrizione o note…"
          className="w-full sm:w-64"
        />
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

      {/* Lista Progetti */}
      {projects.length === 0 ? (
        <EmptyState
          title="Nessun progetto"
          description="Crea il primo progetto per organizzare le tue task e monitorare il progresso."
        />
      ) : filtrati.length === 0 ? (
        <EmptyState
          title="Nessun risultato"
          description="Nessun progetto corrisponde ai criteri di ricerca impostati."
        />
      ) : (
        <div className="space-y-4">
          {filtrati.map((p) => {
            const projectTasks = p.tasks ?? [];
            const totalTasks = projectTasks.length;
            const completedTasks = projectTasks.filter((t) => t.status === 'completata').length;
            const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

            return (
              <div
                key={p.id}
                className="rounded-xl border border-border-soft bg-surface-2 p-5 transition-colors hover:border-zinc-700"
              >
                {/* Header card */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-zinc-100">{p.name}</h3>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${COLORE_STATO[p.status]}`}
                      >
                        {ETICHETTA_STATO[p.status]}
                      </span>
                    </div>

                    {p.dueDate && (
                      <p className="mt-1 text-xs text-zinc-400">
                        📅 Scadenza: {new Date(p.dueDate).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => apriModale(p)}
                      className="rounded-lg px-2.5 py-1 text-xs text-zinc-400 hover:bg-surface-3 hover:text-zinc-200"
                      title="Modifica progetto"
                    >
                      ✎ Modifica
                    </button>
                    <button
                      onClick={() => deleteProject(p.id)}
                      className="rounded-lg px-2.5 py-1 text-xs text-red-400 hover:bg-red-900/40"
                      title="Elimina progetto"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {p.description && (
                  <p className="mt-2 text-sm text-zinc-300 leading-relaxed">{p.description}</p>
                )}

                {/* Barra di Avanzamento basata sui Task collegati */}
                <div className="mt-4 rounded-lg bg-surface-1/60 p-3.5 border border-border-soft/60">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-zinc-300">
                      Progresso: {completedTasks} su {totalTasks} task completate
                    </span>
                    <span className="font-bold text-primary-400">{percentage}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        percentage === 100
                          ? 'bg-emerald-500'
                          : percentage > 50
                          ? 'bg-primary-500'
                          : 'bg-amber-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>

                {/* Task collegati */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      Task collegati ({totalTasks})
                    </h4>
                    {activeProjectIdForTask !== p.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveProjectIdForTask(p.id);
                          setNewQuickTaskTitle('');
                        }}
                        className="text-xs text-primary-400 hover:underline"
                      >
                        + Aggiungi task
                      </button>
                    )}
                  </div>

                  {activeProjectIdForTask === p.id && (
                    <div className="flex gap-2 pt-1">
                      <Input
                        value={newQuickTaskTitle}
                        onChange={(e) => setNewQuickTaskTitle(e.target.value)}
                        placeholder="Nome della nuova task per questo progetto…"
                        className="flex-1 text-xs"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAggiungiTaskAProgetto(p.id);
                          }
                        }}
                      />
                      <Button
                        className="px-2.5 py-1 text-xs"
                        onClick={() => handleAggiungiTaskAProgetto(p.id)}
                      >
                        Salva
                      </Button>
                      <Button
                        className="px-2.5 py-1 text-xs"
                        variant="ghost"
                        onClick={() => setActiveProjectIdForTask(null)}
                      >
                        Annulla
                      </Button>
                    </div>
                  )}

                  {projectTasks.length === 0 ? (
                    <p className="text-xs italic text-zinc-500">
                      Nessun task collegato a questo progetto. Crea un task qui o dalla to-do list.
                    </p>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      {projectTasks.map((t) => (
                        <div
                          key={t.id}
                          className="flex items-center gap-2.5 rounded-lg bg-surface-3/60 px-3 py-2 text-xs"
                        >
                          <input
                            type="checkbox"
                            checked={t.status === 'completata'}
                            onChange={() => handleToggleTaskStatus(t)}
                            className="h-3.5 w-3.5 rounded accent-emerald-500 cursor-pointer"
                          />
                          <span
                            className={`flex-1 ${
                              t.status === 'completata'
                                ? 'line-through text-zinc-500'
                                : 'text-zinc-200'
                            }`}
                          >
                            {t.title}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] ${
                              t.priority === 'alta'
                                ? 'bg-red-950/60 text-red-300'
                                : t.priority === 'media'
                                ? 'bg-amber-950/60 text-amber-300'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {t.priority}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {p.notes && (
                  <div className="mt-4 rounded-lg bg-surface-1/40 p-3 text-xs text-zinc-400 border border-border-soft/40">
                    <p className="font-semibold text-zinc-300 mb-0.5">Note di progetto:</p>
                    <p className="whitespace-pre-wrap">{p.notes}</p>
                  </div>
                )}

                {p.links && p.links.length > 0 && (
                  <div className="mt-4 border-t border-border-soft/50 pt-3">
                    <p className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                      Link e risorse collegate
                    </p>
                    <LinkList links={p.links} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modale Creazione / Modifica Progetto */}
      <Modal
        open={modalOpen}
        title={editing ? 'Modifica progetto' : 'Nuovo progetto'}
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
            <Label>Nome del progetto</Label>
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="es. Ristrutturazione studio, Lancio portfolio..."
              autoFocus
            />
          </div>

          <div>
            <Label>Descrizione (opzionale)</Label>
            <Textarea
              rows={2}
              value={descrizione}
              onChange={(e) => setDescrizione(e.target.value)}
              placeholder="Obiettivi e sintesi del progetto..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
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

            <div>
              <Label>Data di scadenza (opzionale)</Label>
              <Input
                type="date"
                value={scadenza}
                onChange={(e) => setScadenza(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Note (opzionale)</Label>
            <Textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Appunti, decisioni prese, vincoli..."
            />
          </div>

          <div>
            <Label>Link e risorse (documenti, repository, video)</Label>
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
            <Button type="submit">{editing ? 'Salva modifiche' : 'Crea progetto'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
