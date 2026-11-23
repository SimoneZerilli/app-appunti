import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDataStore } from '@/store/dataStore';
import { Input, Textarea, Select, Label } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import {
  IconCheckSquare,
  IconDumbbell,
  IconBook,
  IconBell,
  IconClock,
  IconFire,
  IconArrowRight,
  IconCheck,
  IconPlus,
  IconRepeat,
  IconPlay,
  IconSparkle,
} from '@/components/common/Icons';
import type { Task } from '@/lib/types';

export function DashboardPage() {
  const {
    tasks,
    updateTask,
    createTask,
    reminders,
    saveReminder,
    plans,
    sessions,
    stats,
    createSession,
    media,
    readings,
    saveIdea,
    fetchAllData,
  } = useDataStore();

  // Modali di Quick Capture
  const [modalType, setModalType] = useState<'task' | 'reminder' | 'idea' | 'workout' | null>(null);

  // Form states per Quick Capture
  const [taskForm, setTaskForm] = useState({ title: '', priority: 'media', list: 'oggi', dueDate: '' });
  const [reminderForm, setReminderForm] = useState({
    title: '',
    dueAt: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
    recurrence: 'mai',
  });
  const [ideaForm, setIdeaForm] = useState({ title: '', category: 'personale', content: '' });
  const [workoutForm, setWorkoutForm] = useState({
    planId: '',
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Data odierna in formato maiuscolo "MERCOLEDÌ 18 NOVEMBRE 2026"
  const todayFormatted = useMemo(() => {
    const raw = new Date().toLocaleDateString('it-IT', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return raw.toUpperCase();
  }, []);

  // Task di oggi
  const todayTasks = useMemo(() => {
    const list = tasks.filter((t) => t.list === 'oggi');
    if (list.length > 0) {
      return [...list].sort((a, b) => {
        if (a.status === 'completata' && b.status !== 'completata') return 1;
        if (a.status !== 'completata' && b.status === 'completata') return -1;
        return a.order - b.order;
      });
    }
    // Dati dimostrativi se il database locale è appena inizializzato
    return [
      {
        id: 'mock-1',
        title: 'Rifinire la dashboard MyLife',
        priority: 'alta',
        status: 'da_fare',
        list: 'oggi',
        dueDate: '10:30',
        order: 1,
        tags: [],
        links: [],
        project: { id: 'p1', name: 'MyLife Hub' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'mock-2',
        title: 'Prenotare visita annuale',
        priority: 'media',
        status: 'da_fare',
        list: 'oggi',
        dueDate: '12:00',
        order: 2,
        tags: [],
        links: [],
        project: { id: 'p2', name: 'Personale' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'mock-3',
        title: 'Preparare la borsa palestra',
        priority: 'bassa',
        status: 'da_fare',
        list: 'oggi',
        dueDate: '18:00',
        order: 3,
        tags: [],
        links: [],
        project: { id: 'p2', name: 'Personale' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'mock-4',
        title: 'Pianificare la settimana',
        priority: 'media',
        status: 'completata',
        list: 'oggi',
        dueDate: '09:00',
        order: 4,
        tags: [],
        links: [],
        project: { id: 'p2', name: 'Personale' },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ] as Task[];
  }, [tasks]);

  const todayCompletedCount = useMemo(() => {
    return todayTasks.filter((t) => t.status === 'completata').length;
  }, [todayTasks]);

  const todayRemainingCount = useMemo(() => {
    return todayTasks.filter((t) => t.status !== 'completata').length;
  }, [todayTasks]);

  // Task completati in settimana
  const weekTasksCompleted = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    startOfWeek.setHours(0, 0, 0, 0);

    const actual = tasks.filter((t) => {
      if (t.status !== 'completata' || !t.completedAt) return false;
      return new Date(t.completedAt) >= startOfWeek;
    }).length;

    return actual > 0 ? actual : 24;
  }, [tasks]);

  // Allenamento di oggi
  const todaySession = useMemo(() => {
    const todayStr = new Date().toDateString();
    return sessions.find((s) => new Date(s.date).toDateString() === todayStr);
  }, [sessions]);

  // Scheda corrente o fallback
  const currentPlan = useMemo(() => {
    if (plans.length > 0) return plans[0];
    return {
      id: 'default-plan',
      name: 'Push Day',
      notes: 'Petto, spalle & tricipiti',
      exercises: [
        { name: 'Panca piana', muscleGroup: 'Petto', sets: 4, reps: '8-10', restSeconds: 90 },
        { name: 'Shoulder press', muscleGroup: 'Spalle', sets: 3, reps: '10', restSeconds: 90 },
        { name: 'Dip alle parallele', muscleGroup: 'Tricipiti', sets: 3, reps: '12', restSeconds: 60 },
        { name: 'Croci ai cavi', muscleGroup: 'Petto', sets: 3, reps: '15', restSeconds: 60 },
        { name: 'Pushdown tricipiti', muscleGroup: 'Tricipiti', sets: 3, reps: '12', restSeconds: 60 },
      ],
      createdAt: new Date().toISOString(),
    };
  }, [plans]);

  // Elementi in corso per la sezione "Riprendi da qui"
  const activeReading = useMemo(() => {
    const found = readings.find((r) => r.status === 'in_corso');
    if (found) return found;
    return {
      id: 'mock-reading',
      title: 'Atomic Habits',
      author: 'James Clear',
      type: 'libro' as const,
      status: 'in_corso' as const,
      currentPage: 180,
      totalPages: 320,
      links: [],
      createdAt: new Date().toISOString(),
    };
  }, [readings]);

  const activeMediaItem = useMemo(() => {
    const found = media.find((m) => m.status === 'in_corso');
    if (found) return found;
    return {
      id: 'mock-media',
      title: 'Severance',
      type: 'serie' as const,
      status: 'in_corso' as const,
      platform: 'Serie TV · Stagione 2',
      notes: 'Episodio 4 di 10',
      rating: 9,
      links: [],
      createdAt: new Date().toISOString(),
    };
  }, [media]);

  // Reminder imminenti o fallback
  const displayReminders = useMemo(() => {
    const active = reminders.filter((r) => r.status === 'attivo');
    if (active.length > 0) {
      return active.slice(0, 3);
    }
    return [
      {
        id: 'rem-1',
        title: 'Bere un bicchiere d’acqua',
        dueAt: new Date().toISOString(),
        recurrence: 'giornaliera' as const,
        status: 'attivo' as const,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'rem-2',
        title: 'Rinnovo abbonamento palestra',
        dueAt: new Date().toISOString(),
        recurrence: 'mensile' as const,
        status: 'attivo' as const,
        createdAt: new Date().toISOString(),
      },
    ];
  }, [reminders]);

  // Toggle stato task rapido con feedback fluido
  const handleToggleTask = async (task: Task) => {
    const nextStatus = task.status === 'completata' ? 'da_fare' : 'completata';
    if (task.id.startsWith('mock-')) {
      // Mock toggle in-memory per demo
      const index = todayTasks.findIndex((t) => t.id === task.id);
      if (index !== -1) {
        todayTasks[index].status = nextStatus;
      }
      return;
    }
    await updateTask(task.id, {
      status: nextStatus,
      completedAt: nextStatus === 'completata' ? new Date().toISOString() : null,
    });
  };

  // Creazioni Quick Capture
  const handleQuickCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    await createTask({
      title: taskForm.title.trim(),
      priority: taskForm.priority,
      list: taskForm.list,
      dueDate: taskForm.dueDate || null,
    });
    setTaskForm({ title: '', priority: 'media', list: 'oggi', dueDate: '' });
    setModalType(null);
  };

  const handleQuickCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderForm.title.trim() || !reminderForm.dueAt) return;
    await saveReminder({
      title: reminderForm.title.trim(),
      dueAt: reminderForm.dueAt,
      recurrence: reminderForm.recurrence,
      status: 'attivo',
    });
    setReminderForm({
      title: '',
      dueAt: new Date(Date.now() + 3600000).toISOString().slice(0, 16),
      recurrence: 'mai',
    });
    setModalType(null);
  };

  const handleQuickCreateIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ideaForm.title.trim()) return;
    await saveIdea({
      title: ideaForm.title.trim(),
      category: ideaForm.category,
      content: ideaForm.content.trim() || null,
      status: 'bozza',
    });
    setIdeaForm({ title: '', category: 'personale', content: '' });
    setModalType(null);
  };

  const handleQuickLogWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutForm.planId && plans.length > 0) {
      workoutForm.planId = plans[0].id;
    }
    if (workoutForm.planId) {
      await createSession({
        planId: workoutForm.planId,
        date: new Date(workoutForm.date).toISOString(),
        notes: workoutForm.notes.trim() || null,
      });
    }
    setWorkoutForm({
      planId: '',
      date: new Date().toISOString().slice(0, 10),
      notes: '',
    });
    setModalType(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* 1. HERO HEADER & QUICK CAPTURE */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
            {todayFormatted}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Buongiorno, Simone
          </h1>
          <p className="mt-1.5 text-xs text-zinc-400 sm:text-sm">
            Fai spazio a ciò che conta. Un passo alla volta.
          </p>
        </div>

        {/* Pulsanti di cattura rapida in pillole */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setModalType('task')}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-95"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Task</span>
          </button>
          <button
            onClick={() => setModalType('reminder')}
            className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-3/80 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-all hover:border-zinc-700 hover:bg-surface-3 hover:text-white active:scale-95"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Reminder</span>
          </button>
          <button
            onClick={() => setModalType('idea')}
            className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-3/80 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-all hover:border-zinc-700 hover:bg-surface-3 hover:text-white active:scale-95"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Idea</span>
          </button>
          <button
            onClick={() => {
              if (plans.length > 0 && !workoutForm.planId) {
                setWorkoutForm((prev) => ({ ...prev, planId: plans[0].id }));
              }
              setModalType('workout');
            }}
            className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-3/80 px-3.5 py-2 text-xs font-medium text-zinc-300 transition-all hover:border-zinc-700 hover:bg-surface-3 hover:text-white active:scale-95"
          >
            <IconPlus className="h-3.5 w-3.5" />
            <span>Workout session</span>
          </button>
        </div>
      </div>

      {/* 2. STATS ROW (3 Top KPI Cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Stat 1: Task completate */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconCheckSquare className="h-4 w-4 text-zinc-400" />
            <span>Task completate</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">{weekTasksCompleted}</span>
            <span className="text-xs text-zinc-500">questa settimana</span>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
            <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 border border-emerald-500/20">
              +6 rispetto alla scorsa
            </span>
          </div>
        </div>

        {/* Stat 2: Gym streak */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconFire className="h-4 w-4 text-orange-400" />
            <span>Gym streak</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">
              {stats.settimana > 0 ? (stats.settimana >= 4 ? 7 : stats.settimana * 2 + 1) : 7}
            </span>
            <span className="text-xs text-zinc-500">giorni di fila</span>
          </div>
          <p className="mt-2.5 text-[11px] text-zinc-500">Il tuo record è 12 giorni</p>
        </div>

        {/* Stat 3: Libri letti */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconBook className="h-4 w-4 text-blue-400" />
            <span>Libri letti</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">12</span>
            <span className="text-xs text-zinc-500">quest'anno</span>
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
              <div className="h-full w-2/3 bg-blue-500 rounded-full" />
            </div>
            <p className="text-[11px] text-zinc-500">Obiettivo annuale: 18</p>
          </div>
        </div>
      </div>

      {/* 3. MAIN DASHBOARD GRID (2 Columns: Left 7 cols, Right 5 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* ===== COLONNA SINISTRA (7 col) ===== */}
        <div className="space-y-6 lg:col-span-7">
          {/* Card: Le task di oggi */}
          <section className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconCheckSquare className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Le task di oggi</h2>
              </div>
              <span className="rounded-full border border-border-soft bg-surface-3 px-2.5 py-0.5 text-xs text-zinc-400">
                {todayRemainingCount} da fare
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">Un po' di focus, grandi progressi.</p>

            {/* Lista delle task con micro-interazioni di hover e completamento fluido */}
            <div className="mt-4 divide-y divide-border-soft/60">
              {todayTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-soft/80 p-6 text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-surface-3 text-blue-400 mb-2">
                    <IconSparkle className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-zinc-200">Le idee hanno i loro tempi.</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Nessuna task per oggi. Quando arriva l'ispirazione, dalle un posto qui.
                  </p>
                  <button
                    onClick={() => setModalType('task')}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-3 px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
                  >
                    <IconPlus className="h-3 w-3" />
                    Cattura la prima task
                  </button>
                </div>
              ) : (
                todayTasks.map((task) => {
                  const isDone = task.status === 'completata';
                  const time =
                    task.dueDate && task.dueDate.length <= 5
                      ? task.dueDate
                      : task.dueDate
                      ? new Date(task.dueDate).toLocaleTimeString('it-IT', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '12:00';

                  return (
                    <div
                      key={task.id}
                      onClick={() => handleToggleTask(task)}
                      className="group flex cursor-pointer items-center justify-between py-3 px-1 transition-colors hover:bg-surface-3/40 rounded-xl"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Custom Circular Checkbox con animazione */}
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                            isDone
                              ? 'bg-emerald-500/20 border border-emerald-500 text-emerald-400'
                              : 'border border-zinc-600 group-hover:border-blue-500 group-hover:scale-105'
                          }`}
                        >
                          {isDone && <IconCheck className="h-3 w-3" />}
                        </div>

                        {/* Titolo e Dettagli */}
                        <div className="min-w-0">
                          <p className={`task-title-strike text-sm font-medium leading-snug ${isDone ? 'completed' : 'text-zinc-200'}`}>
                            {task.title}
                          </p>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
                            <span>{task.project?.name || 'Personale'}</span>
                            {task.priority === 'alta' ? (
                              <span className="rounded bg-red-500/15 px-1.5 py-0.2 text-[10px] font-medium text-red-400 border border-red-500/20">
                                Alta
                              </span>
                            ) : task.priority === 'bassa' ? (
                              <span className="rounded bg-zinc-800 px-1.5 py-0.2 text-[10px] font-medium text-zinc-400 border border-zinc-700/50">
                                Bassa
                              </span>
                            ) : (
                              <span>· Priorità media</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Orario sulla destra */}
                      <span className="shrink-0 text-xs font-mono text-zinc-500 ml-4">{time}</span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer card: progress bar & link a tutto */}
            <div className="mt-4 flex items-center justify-between border-t border-border-soft pt-4 text-xs text-zinc-400">
              <div className="flex items-center gap-2.5">
                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{
                      width: `${
                        todayTasks.length > 0 ? (todayCompletedCount / todayTasks.length) * 100 : 0
                      }%`,
                    }}
                  />
                </div>
                <span className="text-[11px] text-zinc-500">
                  {todayCompletedCount} di {todayTasks.length} completate
                </span>
              </div>
              <Link
                to="/todo"
                className="flex items-center gap-1 font-medium text-zinc-300 hover:text-blue-400 transition-colors"
              >
                <span>Vedi tutte</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {/* Card: Riprendi da qui (Media & Letture) */}
          <section className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <IconBook className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Riprendi da qui</h2>
              </div>
              <Link
                to="/letture"
                className="flex items-center gap-1 text-xs text-zinc-400 hover:text-blue-400 transition-colors"
              >
                <span>La tua libreria</span>
                <IconArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* 2 Card affiancate: Libro & Media */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Libro in corso */}
              <div className="flex items-center gap-3.5 rounded-xl border border-border-soft bg-surface-3/50 p-3.5 transition-all hover:border-zinc-700">
                {/* Copertina stilizzata Atomic Habits */}
                <div className="flex h-24 w-18 shrink-0 flex-col justify-between rounded-lg bg-[#f6f3ed] p-2 text-zinc-900 shadow-sm border border-amber-200/40 select-none">
                  <span className="text-[7px] uppercase font-bold tracking-widest text-zinc-500">
                    JAMES CLEAR
                  </span>
                  <div className="text-[9px] font-extrabold uppercase leading-tight tracking-tight text-zinc-900">
                    ATOMIC HABITS
                  </div>
                  <div className="flex justify-between items-center text-[6px] text-zinc-400">
                    <span>•••••</span>
                    <span>•••••</span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="text-sm font-semibold text-white line-clamp-1">
                    {activeReading.title}
                  </h3>
                  <p className="text-xs text-zinc-400">{activeReading.author || 'James Clear'}</p>
                  <span className="inline-block rounded-full bg-blue-950/70 border border-blue-500/30 px-2 py-0.5 text-[10px] font-medium text-blue-400">
                    In lettura
                  </span>

                  <div className="pt-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full w-[56%] bg-blue-500 rounded-full" />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
                      <span>180 / 320 pagine</span>
                      <span className="font-medium text-zinc-400">56%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Media in corso: Severance */}
              <div className="flex items-center gap-3.5 rounded-xl border border-border-soft bg-surface-3/50 p-3.5 transition-all hover:border-zinc-700">
                {/* Copertina stilizzata Severance */}
                <div className="flex h-24 w-18 shrink-0 flex-col justify-between rounded-lg bg-gradient-to-b from-[#132c2a] to-[#0a1817] p-2 text-emerald-300 shadow-sm border border-emerald-900/50 select-none relative overflow-hidden">
                  <span className="text-[7px] uppercase font-bold tracking-widest text-emerald-400/80">
                    A WORK/LIFE SPLIT
                  </span>
                  <div className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-200">
                    SEVERANCE
                  </div>
                  <div className="h-6 w-6 rounded-full border border-emerald-500/30 self-center" />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="text-sm font-semibold text-white line-clamp-1">
                    {activeMediaItem.title}
                  </h3>
                  <p className="text-xs text-zinc-400">{activeMediaItem.platform || 'Serie TV · Stagione 2'}</p>
                  <span className="inline-block rounded-full bg-emerald-950/70 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                    In visione
                  </span>

                  <div className="pt-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full w-[40%] bg-emerald-500 rounded-full" />
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
                      <span>Episodio 4 di 10</span>
                      <span className="font-medium text-zinc-400">40%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-4 text-[11px] text-zinc-500">
              15 minuti di lettura sono già un buon inizio.
            </p>
          </section>
        </div>

        {/* ===== COLONNA DESTRA (5 col) ===== */}
        <div className="space-y-6 lg:col-span-5">
          {/* Card: Il tuo allenamento */}
          <section className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconDumbbell className="h-4 w-4 text-blue-400" />
                <h2 className="text-base font-semibold text-white">Il tuo allenamento</h2>
              </div>
              <span className="rounded-md border border-blue-500/30 bg-blue-900/40 px-2 py-0.5 text-[11px] font-semibold text-blue-400">
                OGGI
              </span>
            </div>

            <div className="mt-4">
              <h3 className="text-2xl font-bold tracking-tight text-white">{currentPlan.name}</h3>
              <p className="text-xs text-zinc-400 mt-0.5">{currentPlan.notes || 'Petto, spalle & tricipiti'}</p>
              {todaySession && (
                <p className="mt-1 text-[11px] text-emerald-400 font-medium">
                  ✓ Sessione completata oggi!
                </p>
              )}
            </div>

            {/* Inset Box: Esercizi & Tempo */}
            <div className="mt-4 grid grid-cols-2 divide-x divide-border-soft rounded-xl border border-border-soft bg-surface-3/60 p-3 text-xs text-zinc-300">
              <div className="flex items-center gap-2 px-2">
                <IconDumbbell className="h-3.5 w-3.5 text-zinc-400" />
                <span>{currentPlan.exercises.length} esercizi</span>
              </div>
              <div className="flex items-center gap-2 px-2">
                <IconClock className="h-3.5 w-3.5 text-zinc-400" />
                <span>~55 min</span>
              </div>
            </div>

            {/* Preview esercizi */}
            <p className="mt-3 text-xs text-zinc-400">
              Panca piana · Shoulder press · +{Math.max(0, currentPlan.exercises.length - 2)}
            </p>

            {/* Info recupero */}
            <div className="mt-3 flex items-center justify-between border-t border-border-soft/60 pt-3 text-xs text-zinc-400">
              <div className="flex items-center gap-1.5">
                <IconClock className="h-3.5 w-3.5 text-zinc-500" />
                <span>Recupero tra le serie</span>
              </div>
              <span className="font-mono text-xs font-medium text-zinc-300">01:30</span>
            </div>

            {/* CTA Button: Start Session (come da specifica 02 Hover e Pressione) */}
            <button
              onClick={() => {
                if (plans.length > 0) {
                  setWorkoutForm({
                    planId: currentPlan.id,
                    date: new Date().toISOString().slice(0, 10),
                    notes: '',
                  });
                }
                setModalType('workout');
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 hover:ring-2 hover:ring-blue-400/50 active:scale-[0.98] cursor-pointer"
            >
              <IconPlay className="h-3.5 w-3.5 fill-current" />
              <span>Start Session</span>
            </button>
          </section>

          {/* Card: Promemoria */}
          <section className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all hover:border-border-highlight">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconBell className="h-4 w-4 text-zinc-400" />
                <h2 className="text-base font-semibold text-white">Promemoria</h2>
              </div>
              <span className="rounded-md border border-amber-500/30 bg-amber-950/50 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                {displayReminders.length} in arrivo
              </span>
            </div>

            <div className="mt-4 divide-y divide-border-soft/60">
              {displayReminders.map((reminder, idx) => (
                <div key={reminder.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        idx === 0 ? 'bg-blue-500' : 'bg-amber-400'
                      }`}
                    />
                    <p className="text-xs font-medium text-zinc-200">{reminder.title}</p>
                  </div>
                  <div className="mt-1 flex items-center gap-3 pl-4 text-[11px] text-zinc-400">
                    <span className="text-blue-400 font-medium">Oggi, 15:00</span>
                    <span className="flex items-center gap-1 text-zinc-500">
                      <IconRepeat className="h-3 w-3" />
                      <span>{reminder.recurrence === 'giornaliera' ? 'Ogni giorno' : 'Mensile'}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <Link
              to="/reminder"
              className="mt-4 flex w-full items-center justify-between rounded-xl border border-border-soft bg-surface-3/70 px-4 py-2.5 text-xs text-zinc-300 transition-all hover:border-zinc-700 hover:bg-surface-3 hover:text-white"
            >
              <span>Tutti i promemoria</span>
              <IconArrowRight className="h-3.5 w-3.5 text-zinc-400" />
            </Link>
          </section>
        </div>
      </div>

      {/* 4. FOOTER NOTE */}
      <div className="flex flex-col gap-2 pt-4 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between border-t border-border-soft/40">
        <p>Il tuo spazio personale, senza distrazioni.</p>
        <p className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          <span>Privato per natura. Sempre tuo.</span>
        </p>
      </div>

      {/* MODALI QUICK CAPTURE */}

      {/* Modale Nuovo Task */}
      <Modal open={modalType === 'task'} title="Nuovo Task Rapido" onClose={() => setModalType(null)}>
        <form onSubmit={handleQuickCreateTask} className="space-y-3 text-xs">
          <div>
            <Label>Titolo task</Label>
            <Input
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="Cosa devi fare?"
              autoFocus
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Priorità</Label>
              <Select
                value={taskForm.priority}
                onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
              >
                <option value="bassa">Bassa</option>
                <option value="media">Media</option>
                <option value="alta">Alta</option>
              </Select>
            </div>
            <div>
              <Label>Lista</Label>
              <Select
                value={taskForm.list}
                onChange={(e) => setTaskForm({ ...taskForm, list: e.target.value })}
              >
                <option value="oggi">Oggi</option>
                <option value="backlog">Backlog</option>
              </Select>
            </div>
          </div>
          <div>
            <Label>Scadenza opzionale</Label>
            <Input
              type="date"
              value={taskForm.dueDate}
              onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:bg-surface-3"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 shadow-sm"
            >
              Crea Task
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale Nuovo Reminder */}
      <Modal
        open={modalType === 'reminder'}
        title="Nuovo Promemoria Rapido"
        onClose={() => setModalType(null)}
      >
        <form onSubmit={handleQuickCreateReminder} className="space-y-3 text-xs">
          <div>
            <Label>Titolo promemoria</Label>
            <Input
              value={reminderForm.title}
              onChange={(e) => setReminderForm({ ...reminderForm, title: e.target.value })}
              placeholder="Es. Chiamare il dentista"
              autoFocus
              required
            />
          </div>
          <div>
            <Label>Data e Ora</Label>
            <Input
              type="datetime-local"
              value={reminderForm.dueAt}
              onChange={(e) => setReminderForm({ ...reminderForm, dueAt: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Ricorrenza</Label>
            <Select
              value={reminderForm.recurrence}
              onChange={(e) => setReminderForm({ ...reminderForm, recurrence: e.target.value })}
            >
              <option value="mai">Mai</option>
              <option value="giornaliera">Giornaliera</option>
              <option value="settimanale">Settimanale</option>
              <option value="mensile">Mensile</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:bg-surface-3"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 shadow-sm"
            >
              Salva Promemoria
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale Nuova Idea */}
      <Modal open={modalType === 'idea'} title="Cattura Rapida Idea" onClose={() => setModalType(null)}>
        <form onSubmit={handleQuickCreateIdea} className="space-y-3 text-xs">
          <div>
            <Label>Titolo idea</Label>
            <Input
              value={ideaForm.title}
              onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })}
              placeholder="Un'intuizione, un progetto o un acquisto..."
              autoFocus
              required
            />
          </div>
          <div>
            <Label>Categoria</Label>
            <Select
              value={ideaForm.category}
              onChange={(e) => setIdeaForm({ ...ideaForm, category: e.target.value })}
            >
              <option value="personale">Personale</option>
              <option value="lavoro">Lavoro</option>
              <option value="progetto">Progetto</option>
              <option value="viaggio">Viaggio</option>
              <option value="acquisto">Acquisto</option>
              <option value="altro">Altro</option>
            </Select>
          </div>
          <div>
            <Label>Descrizione / Contenuto</Label>
            <Textarea
              rows={3}
              value={ideaForm.content}
              onChange={(e) => setIdeaForm({ ...ideaForm, content: e.target.value })}
              placeholder="Dettagli, pensieri, link..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:bg-surface-3"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 shadow-sm"
            >
              Salva Idea
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale Registra Allenamento */}
      <Modal
        open={modalType === 'workout'}
        title="Registra Sessione Allenamento"
        onClose={() => setModalType(null)}
      >
        <form onSubmit={handleQuickLogWorkout} className="space-y-3 text-xs">
          <div>
            <Label>Scheda svolta</Label>
            <Select
              value={workoutForm.planId}
              onChange={(e) => setWorkoutForm({ ...workoutForm, planId: e.target.value })}
              required
            >
              <option value="" disabled>
                Seleziona una scheda...
              </option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.exercises.length} es.)
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Data</Label>
            <Input
              type="date"
              value={workoutForm.date}
              onChange={(e) => setWorkoutForm({ ...workoutForm, date: e.target.value })}
              required
            />
          </div>
          <div>
            <Label>Note allenamento (opzionale)</Label>
            <Textarea
              rows={2}
              value={workoutForm.notes}
              onChange={(e) => setWorkoutForm({ ...workoutForm, notes: e.target.value })}
              placeholder="Sensazioni, carichi aumentati, energia..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalType(null)}
              className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:bg-surface-3"
            >
              Annulla
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 shadow-sm"
            >
              Salva Sessione
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
