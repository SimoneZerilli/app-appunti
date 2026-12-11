import { useEffect, useState, useMemo, useRef } from 'react';
import { useDataStore } from '@/store/dataStore';
import { useUiStore } from '@/store/uiStore';
import { EmptyState } from '@/components/ui/EmptyState';
import { compressImageFile } from '@/lib/imageUtils';
import {
  IconDumbbell,
  IconClock,
  IconFire,
  IconPlay,
  IconCheck,
  IconPlus,
  IconDotsHorizontal,
  IconClose,
  IconTrendingUp,
  IconTrash,
  IconImage,
} from '@/components/common/Icons';
import type { WorkoutPlan, WorkoutExercise, CompletedExercise } from '@/lib/types';

interface LiveSetState {
  weight: number;
  reps: number;
  done: boolean;
}

const STORAGE_DRAFT_KEY = 'gym_live_session_draft';

export function GymPage() {
  const {
    plans,
    sessions,
    stats,
    fetchGym,
    savePlan,
    deletePlan,
    createSession,
    deleteSession,
  } = useDataStore();
  const setError = useUiStore((s) => s.setError);

  // Scheda attualmente selezionata nella vista
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');

  // Modale Sessione Live
  const [liveSessionOpen, setLiveSessionOpen] = useState(false);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [exerciseSetsState, setExerciseSetsState] = useState<Record<string, LiveSetState[]>>({});
  const [sessionNotes, setSessionNotes] = useState('');
  const [confirmDraftCloseOpen, setConfirmDraftCloseOpen] = useState(false);

  // Cronometro sessione live (Elapsed time)
  const [sessionElapsedSeconds, setSessionElapsedSeconds] = useState(0);
  const sessionTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer Recupero & Plank Flottante
  const [timerMode, setTimerMode] = useState<'recupero' | 'plank'>('recupero');
  const [restSecondsLeft, setRestSecondsLeft] = useState(90);
  const [restTimerRunning, setRestTimerRunning] = useState(false);
  const [timerWidgetVisible, setTimerWidgetVisible] = useState(false);
  const restTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Bozza salvata in localStorage
  const [savedDraft, setSavedDraft] = useState<any>(null);

  // Modale Gestione Scheda (Modifica/Crea con aggiunta all'inizio e riordino)
  const [editPlanModalOpen, setEditPlanModalOpen] = useState(false);
  const [editingPlanTarget, setEditingPlanTarget] = useState<WorkoutPlan | null>(null);
  const [planFormName, setPlanFormName] = useState('');
  const [planFormNotes, setPlanFormNotes] = useState('');
  const [planFormExercises, setPlanFormExercises] = useState<WorkoutExercise[]>([]);

  // Modale Storico Sessioni
  const [historyModalOpen, setHistoryModalOpen] = useState(false);

  useEffect(() => {
    fetchGym().catch(() => setError('Impossibile caricare i dati palestra'));

    // Controllo bozza salvata
    try {
      const draftJson = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (draftJson) {
        setSavedDraft(JSON.parse(draftJson));
      }
    } catch {}
  }, [fetchGym, setError]);

  // Lista schede reali dal database
  const allPlans = useMemo<WorkoutPlan[]>(() => {
    return plans;
  }, [plans]);

  // Scheda attiva visualizzata
  const activePlan = useMemo<WorkoutPlan | null>(() => {
    if (allPlans.length === 0) return null;
    return allPlans.find((p) => p.id === selectedPlanId) || allPlans[0];
  }, [allPlans, selectedPlanId]);

  // Calcolo totale serie della scheda attiva
  const totalSets = useMemo(() => {
    if (!activePlan) return 0;
    return activePlan.exercises.reduce((acc, curr) => acc + (curr.sets || 3), 0);
  }, [activePlan]);

  // Timer Sessione (Cronometro avanti)
  useEffect(() => {
    if (liveSessionOpen) {
      sessionTimerRef.current = setInterval(() => {
        setSessionElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
    }
    return () => {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
    };
  }, [liveSessionOpen]);

  // Timer Recupero / Plank (Conto alla rovescia)
  useEffect(() => {
    if (restTimerRunning && restSecondsLeft > 0) {
      restTimerRef.current = setInterval(() => {
        setRestSecondsLeft((prev) => {
          if (prev <= 1) {
            setRestTimerRunning(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (restTimerRef.current) clearInterval(restTimerRef.current);
    }
    return () => {
      if (restTimerRef.current) clearInterval(restTimerRef.current);
    };
  }, [restTimerRunning, restSecondsLeft]);

  // Autosave bozza automatico
  useEffect(() => {
    if (liveSessionOpen && activePlan) {
      const draftData = {
        planId: activePlan.id,
        planName: activePlan.name,
        setsState: exerciseSetsState,
        notes: sessionNotes,
        elapsedSeconds: sessionElapsedSeconds,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify(draftData));
    }
  }, [liveSessionOpen, activePlan, exerciseSetsState, sessionNotes, sessionElapsedSeconds]);

  // Avvio Sessione Live
  const handleStartSession = (plan: WorkoutPlan) => {
    setSelectedPlanId(plan.id);
    setCurrentExerciseIndex(0);

    const initialState: Record<string, LiveSetState[]> = {};
    plan.exercises.forEach((ex) => {
      const setsCount = ex.sets || 3;
      const initialWeight = ex.weight ?? 0;
      let initialReps = 10;
      if (ex.reps.includes('-')) {
        const parts = ex.reps.split('-');
        initialReps = parseInt(parts[0], 10) || 10;
      } else if (ex.durationSeconds) {
        initialReps = ex.durationSeconds;
      } else {
        initialReps = parseInt(ex.reps, 10) || 10;
      }

      initialState[ex.name] = Array.from({ length: setsCount }).map(() => ({
        weight: initialWeight,
        reps: initialReps,
        done: false,
      }));
    });

    setExerciseSetsState(initialState);
    setSessionNotes('');
    setSessionElapsedSeconds(0);
    setRestSecondsLeft(plan.exercises[0]?.restSeconds || 90);
    setRestTimerRunning(false);
    setLiveSessionOpen(true);
  };

  // Riprendi Bozza
  const handleResumeDraft = () => {
    if (!savedDraft || allPlans.length === 0) return;
    const plan = allPlans.find((p) => p.id === savedDraft.planId) || allPlans[0];
    setSelectedPlanId(plan.id);
    setExerciseSetsState(savedDraft.setsState || {});
    setSessionNotes(savedDraft.notes || '');
    setSessionElapsedSeconds(savedDraft.elapsedSeconds || 0);
    setLiveSessionOpen(true);
    setSavedDraft(null);
  };

  const handleDiscardDraft = () => {
    localStorage.removeItem(STORAGE_DRAFT_KEY);
    setSavedDraft(null);
  };

  // Gestione chiusura / annullamento sessione
  const handleRequestCloseLive = () => {
    setConfirmDraftCloseOpen(true);
  };

  const handleConfirmSaveDraft = () => {
    setConfirmDraftCloseOpen(false);
    setLiveSessionOpen(false);
    // Notifica all'utente che è salvata in bozza
    try {
      setSavedDraft(JSON.parse(localStorage.getItem(STORAGE_DRAFT_KEY) || 'null'));
    } catch {}
  };

  const handleConfirmDiscardSession = () => {
    localStorage.removeItem(STORAGE_DRAFT_KEY);
    setSavedDraft(null);
    setConfirmDraftCloseOpen(false);
    setLiveSessionOpen(false);
  };

  // Toggle singola serie
  const handleToggleSet = (exerciseName: string, setIndex: number) => {
    setExerciseSetsState((prev) => {
      const exerciseSets = prev[exerciseName] ? [...prev[exerciseName]] : [];
      if (!exerciseSets[setIndex]) return prev;
      const nextDone = !exerciseSets[setIndex].done;
      exerciseSets[setIndex] = { ...exerciseSets[setIndex], done: nextDone };

      if (nextDone && activePlan) {
        const currentEx = activePlan.exercises.find((e) => e.name === exerciseName);
        const rest = currentEx?.restSeconds || 90;
        setTimerMode('recupero');
        setRestSecondsLeft(rest);
        setRestTimerRunning(true);
      }

      return { ...prev, [exerciseName]: exerciseSets };
    });
  };

  // Modifica carico serie (+/-)
  const handleChangeWeight = (exerciseName: string, setIndex: number, delta: number) => {
    setExerciseSetsState((prev) => {
      const exerciseSets = prev[exerciseName] ? [...prev[exerciseName]] : [];
      if (!exerciseSets[setIndex]) return prev;
      const nextWeight = Math.max(0, exerciseSets[setIndex].weight + delta);
      exerciseSets[setIndex] = { ...exerciseSets[setIndex], weight: nextWeight };
      return { ...prev, [exerciseName]: exerciseSets };
    });
  };

  // Modifica ripetizioni o secondi
  const handleChangeReps = (exerciseName: string, setIndex: number, newReps: number) => {
    setExerciseSetsState((prev) => {
      const exerciseSets = prev[exerciseName] ? [...prev[exerciseName]] : [];
      if (!exerciseSets[setIndex]) return prev;
      exerciseSets[setIndex] = { ...exerciseSets[setIndex], reps: Math.max(0, newReps) };
      return { ...prev, [exerciseName]: exerciseSets };
    });
  };

  // Avvia timer plank dedicato
  const handleStartPlankTimer = (seconds: number) => {
    setTimerMode('plank');
    setRestSecondsLeft(seconds);
    setRestTimerRunning(true);
  };

  // Salva sessione completata con i dettagli delle serie svolte
  const handleCompleteSession = async () => {
    if (activePlan) {
      const completed: CompletedExercise[] = activePlan.exercises.map((ex) => {
        const sets = exerciseSetsState[ex.name] || [];
        const doneSets = sets.filter((s) => s.done);
        const maxWeight = sets.reduce((max, s) => Math.max(max, s.weight || 0), 0);
        return {
          name: ex.name,
          sets: doneSets.length > 0 ? doneSets.length : sets.length || ex.sets,
          weight: maxWeight > 0 ? maxWeight : ex.weight ?? null,
          done: doneSets.length > 0,
        };
      });

      await createSession({
        planId: activePlan.id.startsWith('plan-') ? undefined : activePlan.id,
        date: new Date().toISOString(),
        notes: sessionNotes.trim() || null,
        completed,
      });
      localStorage.removeItem(STORAGE_DRAFT_KEY);
      setSavedDraft(null);
    }
    setLiveSessionOpen(false);
  };

  // Esercizio corrente nella modale live
  const currentLiveExercise = activePlan ? activePlan.exercises[currentExerciseIndex] || activePlan.exercises[0] : undefined;
  const currentSets =
    currentLiveExercise && exerciseSetsState[currentLiveExercise.name]
      ? exerciseSetsState[currentLiveExercise.name]
      : Array.from({ length: currentLiveExercise?.sets || 3 }).map(() => ({
          weight: currentLiveExercise?.weight ?? 0,
          reps: 10,
          done: false,
        }));

  // Formatta secondi MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Apertura modale Modifica/Crea Scheda
  const openEditPlanModal = (plan?: WorkoutPlan) => {
    if (plan) {
      setEditingPlanTarget(plan);
      setPlanFormName(plan.name);
      setPlanFormNotes(plan.notes || '');
      setPlanFormExercises([...plan.exercises]);
    } else {
      setEditingPlanTarget(null);
      setPlanFormName('');
      setPlanFormNotes('');
      setPlanFormExercises([
        {
          name: 'Panca piana',
          muscleGroup: 'Petto',
          sets: 4,
          reps: '8-10',
          weight: 60,
          restSeconds: 90,
        },
      ]);
    }
    setEditPlanModalOpen(true);
  };

  // Aggiungi esercizio IN CIMA (all'inizio) alla scheda
  const handleAddExerciseToTop = () => {
    const newEx: WorkoutExercise = {
      name: '',
      muscleGroup: 'Petto',
      sets: 3,
      reps: '10',
      weight: 20,
      restSeconds: 90,
    };
    setPlanFormExercises([newEx, ...planFormExercises]);
  };

  // Sposta esercizio su/giù
  const handleMoveExercise = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= planFormExercises.length) return;
    const copy = [...planFormExercises];
    const temp = copy[index];
    copy[index] = copy[newIndex];
    copy[newIndex] = temp;
    setPlanFormExercises(copy);
  };

  // Rimuovi esercizio
  const handleRemoveExercise = (index: number) => {
    setPlanFormExercises(planFormExercises.filter((_, i) => i !== index));
  };

  // Upload immagine esercizio (compressa lato client e convertita in DataURL)
  const handleExerciseImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const compressed = await compressImageFile(file);
      setPlanFormExercises((prev) => {
        const copy = [...prev];
        if (copy[index]) {
          copy[index] = { ...copy[index], imageUrl: compressed };
        }
        return copy;
      });
    }
  };

  // Salva scheda dal modale
  const handleSavePlanForm = async () => {
    if (!planFormName.trim()) return;
    await savePlan({
      id: editingPlanTarget && !editingPlanTarget.id.startsWith('plan-') ? editingPlanTarget.id : undefined,
      name: planFormName.trim(),
      notes: planFormNotes.trim() || null,
      exercises: planFormExercises.filter((e) => e.name.trim()),
    });
    setEditPlanModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* BANNER BOZZA SALVATA (se presente) */}
      {savedDraft && !liveSessionOpen && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4 sm:flex-row sm:items-center sm:justify-between text-xs text-amber-200 shadow-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
              ⏱
            </span>
            <div>
              <p className="font-semibold text-white">
                Hai una sessione in bozza salvata ({savedDraft.planName || 'Allenamento'})
              </p>
              <p className="text-[11px] text-amber-300/80">
                Interrotta a {formatTime(savedDraft.elapsedSeconds || 0)}. Vuoi riprenderla da dove avevi lasciato?
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDiscardDraft}
              className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:text-white hover:bg-surface-3 transition-colors"
            >
              Scarta
            </button>
            <button
              onClick={handleResumeDraft}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 transition-all active:scale-95"
            >
              <IconPlay className="h-3 w-3 fill-current" />
              <span>Riprendi bozza</span>
            </button>
          </div>
        </div>
      )}

      {/* 1. HEADER SEZIONE PALESTRA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Palestra</h1>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            Allenati con intenzione. I progressi arrivano una serie alla volta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tasto Timer Riposo / Plank Flottante */}
          <button
            onClick={() => setTimerWidgetVisible((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              timerWidgetVisible || restTimerRunning
                ? 'border-blue-500 bg-blue-600/20 text-blue-400'
                : 'border-border-soft bg-surface-2 text-zinc-300 hover:bg-surface-3 hover:text-white'
            }`}
            title="Apri o chiudi il timer riposo / plank"
          >
            <IconClock className="h-3.5 w-3.5" />
            <span>Timer {restTimerRunning ? `(${formatTime(restSecondsLeft)})` : 'Riposo / Plank'}</span>
          </button>

          {/* Tasto per visualizzare lo storico ed eliminare sessioni passate */}
          <button
            onClick={() => setHistoryModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-2 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-surface-3 hover:text-white transition-colors"
          >
            <IconTrash className="h-3.5 w-3.5 text-zinc-400" />
            <span>Storico ({sessions.length})</span>
          </button>

          <button
            onClick={() => openEditPlanModal()}
            className="flex items-center gap-2 rounded-lg border border-border-soft bg-surface-2 px-3.5 py-2 text-xs font-medium text-zinc-300 shadow-sm transition-all hover:bg-surface-3 hover:text-white hover:border-zinc-700 active:scale-95"
          >
            <IconPlus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Nuova scheda</span>
          </button>
        </div>
      </div>

      {/* 2. RIGA CAROSELLO SCHEDE & TABELLA ROUTINE */}
      {allPlans.length === 0 || !activePlan ? (
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-8">
          <EmptyState
            title="Nessuna scheda di allenamento"
            description="Crea la tua prima scheda per organizzare esercizi, carichi, timer di recupero e sessioni."
          />
          <div className="mt-4 flex justify-center">
            <button
              onClick={() => openEditPlanModal()}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 transition-all"
            >
              <IconPlus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Crea la prima scheda</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {allPlans.map((plan, index) => {
          const isSelected = plan.id === activePlan.id;
          const letter = String.fromCharCode(65 + index); // A, B, C
          const isTodaySplit = index === 0;

          const muscleTags = Array.from(
            new Set(plan.exercises.map((e) => e.muscleGroup.split('·')[0].trim()))
          ).slice(0, 3);

          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlanId(plan.id)}
              className={`group relative cursor-pointer rounded-2xl border p-5 transition-all duration-200 ${
                isSelected
                  ? 'border-blue-500/80 bg-surface-2 ring-1 ring-blue-500/40 shadow-lg'
                  : 'border-border-soft bg-surface-2 hover:border-zinc-700 hover:bg-surface-2/90'
              }`}
            >
              {/* Header scheda */}
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                <span>SCHEDA {letter}</span>
                <div className="flex items-center gap-1.5">
                  {isTodaySplit && (
                    <span className="rounded bg-blue-900/50 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold text-blue-400">
                      OGGI
                    </span>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditPlanModal(plan);
                    }}
                    className="p-1 rounded text-zinc-500 hover:text-white hover:bg-surface-3 transition-colors"
                    title="Modifica questa scheda"
                  >
                    <IconDotsHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Titolo e Sottotitolo */}
              <div className="mt-3">
                <h3 className="text-2xl font-bold tracking-tight text-white">{plan.name}</h3>
                <p className="mt-0.5 text-xs text-zinc-400">{plan.notes || 'Full body'}</p>
              </div>

              {/* Tag muscoli */}
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {muscleTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-border-soft/60 bg-surface-3 px-2 py-0.5 text-[10px] text-zinc-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              {/* Footer card: esercizi e tempo */}
              <div className="mt-5 flex items-center justify-between border-t border-border-soft/60 pt-3 text-xs text-zinc-400">
                <div className="flex items-center gap-1.5">
                  <IconDumbbell className="h-3.5 w-3.5 text-zinc-500" />
                  <span>{plan.exercises.length} esercizi</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <IconClock className="h-3.5 w-3.5 text-zinc-500" />
                  <span>~{Math.max(15, plan.exercises.length * 10)} min</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. TABELLA ROUTINE DETTAGLIATA (Esercizi Scheda Selezionata) */}
      <section className="rounded-2xl border border-border-soft bg-surface-2 p-6 transition-all">
        {/* Intestazione blocco */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border-soft pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-tight">
                {activePlan.name} {activePlan.notes ? `/ ${activePlan.notes}` : ''}
              </h2>
              {/* Pulsanti Modifica ed Elimina Scheda */}
              <button
                onClick={() => openEditPlanModal(activePlan)}
                className="rounded-md border border-border-soft bg-surface-3 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
              >
                ✎ Modifica
              </button>
              <button
                onClick={async () => {
                  if (window.confirm(`Sei sicuro di voler eliminare la scheda "${activePlan.name}"?`)) {
                    await deletePlan(activePlan.id);
                  }
                }}
                className="flex items-center gap-1 rounded-md border border-red-500/30 bg-red-950/20 px-2.5 py-1 text-[11px] font-medium text-red-400 hover:bg-red-900/30 transition-colors"
                title="Elimina questa scheda"
              >
                <IconTrash className="h-3 w-3" />
                <span>Elimina</span>
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              {activePlan.exercises.length} esercizi · {totalSets} serie · Riposa bene, mantieni il controllo.
            </p>
          </div>

          <button
            onClick={() => handleStartSession(activePlan)}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-600/30 transition-all hover:bg-blue-500 active:scale-95 cursor-pointer"
          >
            <IconPlay className="h-3.5 w-3.5 fill-current" />
            <span>Avvia sessione</span>
          </button>
        </div>

        {/* Tabella degli Esercizi */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border-soft/60 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="py-3 px-2 w-10">#</th>
                <th className="py-3 px-3">Esercizio</th>
                <th className="py-3 px-3">Serie × Rip. / Durata</th>
                <th className="py-3 px-3">Carico</th>
                <th className="py-3 px-3">Recupero</th>
                <th className="py-3 px-2 text-right">Tutorial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/40">
              {activePlan.exercises.map((ex, idx) => {
                const isFirst = idx === 0;
                const isDuration = ex.durationSeconds || ex.reps.endsWith('s') || ex.reps.includes('sec');

                return (
                  <tr
                    key={ex.id || ex.name + idx}
                    className={`transition-colors hover:bg-surface-3/40 ${
                      isFirst ? 'bg-blue-600/10' : ''
                    }`}
                  >
                    {/* Numero */}
                    <td className="py-3.5 px-2 font-mono text-zinc-500 text-[11px]">{idx + 1}</td>

                    {/* Nome & Gruppo + Immagine anteprima se presente */}
                    <td className="py-3.5 px-3 min-w-[200px]">
                      <div className="flex items-center gap-3">
                        {ex.imageUrl && (
                          <img
                            src={ex.imageUrl}
                            alt={ex.name}
                            className="h-10 w-10 rounded-lg object-cover border border-border-soft shrink-0"
                          />
                        )}
                        <div>
                          <p className="font-semibold text-zinc-100">{ex.name}</p>
                          <p className="text-[11px] text-zinc-500">{ex.muscleGroup}</p>
                        </div>
                      </div>
                    </td>

                    {/* Serie x Rip o Durata isometrica */}
                    <td className="py-3.5 px-3 font-medium text-zinc-300">
                      <span className="flex items-center gap-1.5">
                        <span>{ex.sets} × {ex.reps}</span>
                        {isDuration && (
                          <span className="rounded bg-blue-950/60 border border-blue-500/30 px-1.5 py-0.2 text-[9px] text-blue-400">
                            isometria
                          </span>
                        )}
                      </span>
                    </td>

                    {/* Carico */}
                    <td className="py-3.5 px-3 font-semibold text-zinc-200">
                      {ex.weight ? `${ex.weight} kg` : 'A corpo libero'}
                    </td>

                    {/* Recupero */}
                    <td className="py-3.5 px-3">
                      <span className="flex items-center gap-1.5 text-zinc-400 font-mono text-[11px]">
                        <IconClock className="h-3 w-3 text-zinc-500" />
                        <span>{ex.restSeconds || 90}s</span>
                      </span>
                    </td>

                    {/* Tutorial Video Link */}
                    <td className="py-3.5 px-2 text-right">
                      {ex.youtubeUrl ? (
                        <a
                          href={ex.youtubeUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-soft bg-surface-3 text-red-400 hover:border-red-500/40 hover:text-red-300 transition-colors"
                          title="Guarda tutorial"
                        >
                          <IconPlay className="h-3 w-3 fill-current" />
                        </a>
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-soft/50 bg-surface-3/50 text-zinc-600">
                          <IconPlay className="h-3 w-3 fill-current" />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}

      {/* 4. RIGA KPI STATS INFERIORE REALI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Stat 1: Allenamenti settimana */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconFire className="h-4 w-4 text-orange-400" />
            <span>Questa settimana</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">
              {stats.settimana} {stats.settimana === 1 ? 'sessione' : 'sessioni'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">
            {stats.mese} {stats.mese === 1 ? 'sessione' : 'sessioni'} nel mese corrente
          </p>
        </div>

        {/* Stat 2: Ultima Sessione */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconClock className="h-4 w-4 text-blue-400" />
            <span>Ultima sessione</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-white truncate">
              {sessions.length > 0
                ? new Date(sessions[0].date).toLocaleDateString('it-IT', {
                    day: 'numeric',
                    month: 'short',
                  })
                : 'Nessuna'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">
            {sessions.length > 0
              ? sessions[0].plan?.name || 'Allenamento registrato'
              : 'Avvia una scheda per registrare la prima sessione'}
          </p>
        </div>

        {/* Stat 3: Totale Sessioni & Schede */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconTrendingUp className="h-4 w-4 text-emerald-400" />
            <span>Storico complessivo</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">{sessions.length}</span>
            <span className="text-xs text-zinc-500">allenamenti totali</span>
          </div>
          <p className="mt-2 text-[11px] font-medium text-emerald-400">
            {allPlans.length} {allPlans.length === 1 ? 'scheda attiva' : 'schede attive'}
          </p>
        </div>
      </div>

      {/* 5. MODALE SESSIONE LIVE (Logger Interattivo) */}
      {liveSessionOpen && activePlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={handleRequestCloseLive}
          />

          <div className="relative z-10 w-full max-w-2xl rounded-2xl border border-border-soft bg-surface-2 p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            {/* Header Live Session */}
            <div className="flex items-center justify-between border-b border-border-soft pb-4">
              <div>
                <span className="rounded-md border border-blue-500/30 bg-blue-900/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-400">
                  SESSIONE LIVE
                </span>
                <h3 className="mt-1 text-xl font-bold text-white tracking-tight">
                  {activePlan.name} {activePlan.notes ? `- ${activePlan.notes}` : ''}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                {/* Timer di sessione live */}
                <div className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-3 px-3 py-1.5 text-xs font-mono font-semibold text-zinc-200">
                  <IconClock className="h-3.5 w-3.5 text-blue-400" />
                  <span>{formatTime(sessionElapsedSeconds)}</span>
                </div>
                <button
                  onClick={handleRequestCloseLive}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-3 hover:text-white transition-colors"
                  title="Chiudi o salva come bozza"
                >
                  <IconClose className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Esercizio Corrente con Navigator */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                    ESERCIZIO {currentExerciseIndex + 1} DI {activePlan.exercises.length}
                  </span>
                  <h4 className="text-xl font-bold text-white tracking-tight">
                    {currentLiveExercise?.name}
                  </h4>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {currentLiveExercise?.sets} serie × {currentLiveExercise?.reps} · Target{' '}
                    {currentLiveExercise?.weight || 0} kg · Recupero{' '}
                    {currentLiveExercise?.restSeconds || 90}s
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {/* Se l'esercizio è un plank o durata, pulsante rapido per timer plank */}
                  {(currentLiveExercise?.durationSeconds || currentLiveExercise?.reps.includes('s')) && (
                    <button
                      onClick={() =>
                        handleStartPlankTimer(
                          currentLiveExercise.durationSeconds ||
                            parseInt(currentLiveExercise.reps, 10) ||
                            45
                        )
                      }
                      className="flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-950/40 px-3 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-900/50 transition-colors"
                    >
                      <IconClock className="h-3 w-3" />
                      <span>Avvia timer plank ({currentLiveExercise.reps})</span>
                    </button>
                  )}

                  {currentLiveExercise?.youtubeUrl && (
                    <a
                      href={currentLiveExercise.youtubeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 rounded-lg border border-red-900/40 bg-red-950/20 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-950/40 transition-colors"
                    >
                      <IconPlay className="h-3 w-3 fill-current" />
                      <span>Tutorial</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Selettore rapido esercizi */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {activePlan.exercises.map((ex, idx) => (
                  <button
                    key={ex.name + idx}
                    onClick={() => setCurrentExerciseIndex(idx)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      idx === currentExerciseIndex
                        ? 'bg-blue-600 text-white'
                        : 'bg-surface-3 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {idx + 1}. {ex.name.split(' ')[0]}
                  </button>
                ))}
              </div>

              {/* Tabella interattiva serie */}
              <div className="overflow-x-auto rounded-xl border border-border-soft bg-surface-3/60 p-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-soft/60 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="py-2.5 px-3">Serie</th>
                      <th className="py-2.5 px-3">Ultima Volta</th>
                      <th className="py-2.5 px-3 text-center">Carico (KG)</th>
                      <th className="py-2.5 px-3 text-center">
                        {currentLiveExercise?.durationSeconds || currentLiveExercise?.reps.includes('s')
                          ? 'Sec.'
                          : 'Rip.'}
                      </th>
                      <th className="py-2.5 px-3 text-center">Fatto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-soft/40">
                    {currentSets.map((s, idx) => (
                      <tr key={idx} className="transition-colors hover:bg-surface-2/40">
                        <td className="py-2.5 px-3 font-mono font-medium text-zinc-400">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 text-zinc-400">
                          {currentLiveExercise?.weight || 0} kg × {currentLiveExercise?.reps}
                        </td>

                        {/* Modifica Carico (- / +) */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() =>
                                currentLiveExercise &&
                                handleChangeWeight(currentLiveExercise.name, idx, -2.5)
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-soft bg-surface-2 text-zinc-300 hover:border-zinc-600 active:scale-95"
                            >
                              -
                            </button>
                            <span className="w-12 text-center font-semibold text-white">
                              {s.weight}
                            </span>
                            <button
                              onClick={() =>
                                currentLiveExercise &&
                                handleChangeWeight(currentLiveExercise.name, idx, 2.5)
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-soft bg-surface-2 text-zinc-300 hover:border-zinc-600 active:scale-95"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Ripetizioni o Durata in secondi */}
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            value={s.reps}
                            onChange={(e) =>
                              currentLiveExercise &&
                              handleChangeReps(
                                currentLiveExercise.name,
                                idx,
                                parseInt(e.target.value, 10) || 0
                              )
                            }
                            className="w-14 rounded-lg border border-border-soft bg-surface-2 py-1 text-center font-semibold text-white focus:border-blue-500 focus:outline-none"
                          />
                        </td>

                        {/* Checkbox Serie Fatta */}
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() =>
                              currentLiveExercise && handleToggleSet(currentLiveExercise.name, idx)
                            }
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-all active:scale-95 ${
                              s.done
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                                : 'border-zinc-700 bg-surface-2 text-transparent hover:border-blue-500'
                            }`}
                          >
                            <IconCheck className="h-4 w-4 stroke-[3]" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-[11px] text-zinc-500">
                Modifica il carico con - / + · Spunta ogni serie completata.
              </p>

              {/* Note della sessione */}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Nota della sessione
                </label>
                <textarea
                  rows={2}
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  className="w-full rounded-xl border border-border-soft bg-surface-3 p-3 text-xs text-zinc-200 placeholder-zinc-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Footer Sessione Live */}
            <div className="flex items-center justify-between border-t border-border-soft pt-4">
              <button
                onClick={() => setConfirmDraftCloseOpen(true)}
                className="text-xs text-red-400 hover:text-red-300 font-medium"
              >
                Annulla allenamento
              </button>

              <button
                onClick={handleCompleteSession}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 active:scale-95 transition-all"
              >
                <span>Chiudi e salva registro</span>
                <span>→</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. WIDGET FLOTTANTE TIMER DI RECUPERO E PLANK */}
      {(liveSessionOpen || timerWidgetVisible || restTimerRunning) && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center justify-between rounded-2xl border border-blue-500/40 bg-surface-2/95 p-4 shadow-2xl backdrop-blur-md w-56 space-y-2.5 select-none animate-in fade-in">
          <div className="flex items-center justify-between w-full text-[10px] font-semibold uppercase tracking-wider text-blue-400">
            <span className="flex items-center gap-1">
              <IconClock className="h-3 w-3" />
              <span>{timerMode === 'recupero' ? 'RECUPERO' : 'TIMER PLANK'}</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  const nextMode = timerMode === 'recupero' ? 'plank' : 'recupero';
                  setTimerMode(nextMode);
                  setRestSecondsLeft(nextMode === 'recupero' ? 90 : 45);
                  setRestTimerRunning(false);
                }}
                className="rounded p-0.5 text-zinc-400 hover:text-white hover:bg-surface-3 transition-colors"
                title="Cambia tra Recupero e Plank"
              >
                ⇄
              </button>
              {!liveSessionOpen && (
                <button
                  onClick={() => {
                    setTimerWidgetVisible(false);
                    setRestTimerRunning(false);
                  }}
                  className="rounded p-0.5 text-zinc-400 hover:text-white hover:bg-surface-3 transition-colors ml-1"
                  title="Chiudi widget timer"
                >
                  <IconClose className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          <div className={`text-3xl font-black font-mono tracking-tight ${restSecondsLeft === 0 ? 'text-emerald-400 animate-pulse' : 'text-white'}`}>
            {formatTime(restSecondsLeft)}
          </div>

          {/* Preset rapidi */}
          <div className="flex items-center justify-center gap-1 w-full text-[10px]">
            {[30, 45, 60, 90, 120].map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  setRestSecondsLeft(sec);
                  setRestTimerRunning(true);
                }}
                className={`rounded px-1.5 py-0.5 font-mono transition-colors ${
                  restSecondsLeft === sec
                    ? 'bg-blue-600 text-white'
                    : 'bg-surface-3 text-zinc-400 hover:text-white'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 w-full pt-1">
            <button
              onClick={() => setRestTimerRunning(!restTimerRunning)}
              className="flex-1 flex items-center justify-center gap-1 rounded-lg border border-border-soft bg-surface-3 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white hover:border-zinc-500 transition-colors"
            >
              <span>{restTimerRunning ? 'Pausa' : 'Avvia'}</span>
            </button>
            <button
              onClick={() => {
                setRestSecondsLeft(timerMode === 'recupero' ? 90 : 45);
                setRestTimerRunning(false);
              }}
              className="rounded-lg border border-border-soft bg-surface-3 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-white hover:border-zinc-500 transition-colors"
              title="Reset timer"
            >
              ↺
            </button>
          </div>
        </div>
      )}

      {/* 7. DIALOG CONFERMA CHIUSURA BOZZA */}
      {confirmDraftCloseOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-xs" />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-border-soft bg-surface-2 p-5 shadow-2xl space-y-3">
            <h4 className="text-sm font-bold text-white">Interrompere la sessione?</h4>
            <p className="text-xs text-zinc-400">
              Puoi salvare i progressi svolti finora come bozza per riprenderli più tardi, oppure
              scartare la sessione.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={handleConfirmSaveDraft}
                className="rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
              >
                Salva come bozza e chiudi
              </button>
              <button
                onClick={handleConfirmDiscardSession}
                className="rounded-xl border border-red-900/40 bg-red-950/20 py-2 text-xs font-medium text-red-400 hover:bg-red-950/40 transition-colors"
              >
                Scarta sessione
              </button>
              <button
                onClick={() => setConfirmDraftCloseOpen(false)}
                className="rounded-xl py-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                Continua ad allenarti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODALE MODIFICA / CREA SCHEDA (con aggiunta all'inizio e riordino) */}
      {editPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={() => setEditPlanModalOpen(false)}
          />

          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-border-soft bg-surface-2 p-6 shadow-2xl space-y-4 overflow-hidden">
            <div className="flex items-center justify-between border-b border-border-soft pb-3 shrink-0">
              <div>
                <h3 className="text-base font-bold text-white">
                  {editingPlanTarget ? `Modifica Scheda: ${editingPlanTarget.name}` : 'Nuova Scheda Allenamento'}
                </h3>
                <p className="text-[11px] text-zinc-500">
                  Aggiungi, rimuovi o riordina gli esercizi della routine
                </p>
              </div>
              <button
                onClick={() => setEditPlanModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              {/* Dati Scheda */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Nome scheda
                  </label>
                  <input
                    type="text"
                    value={planFormName}
                    onChange={(e) => setPlanFormName(e.target.value)}
                    placeholder="Es. Spinta, Trazione, Gambe..."
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                    Gruppi muscolari / Sottotitolo
                  </label>
                  <input
                    type="text"
                    value={planFormNotes}
                    onChange={(e) => setPlanFormNotes(e.target.value)}
                    placeholder="Es. Petto-Tricipiti, Quadricipiti-Femorali..."
                    className="w-full rounded-xl border border-border-soft bg-surface-3 px-3.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Pulsante per aggiungere esercizio ALL'INIZIO */}
              <div className="flex items-center justify-between border-t border-border-soft/60 pt-3">
                <span className="font-semibold text-zinc-200">
                  Esercizi ({planFormExercises.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddExerciseToTop}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-blue-500 transition-all active:scale-95"
                >
                  <IconPlus className="h-3.5 w-3.5" />
                  <span>+ Aggiungi esercizio in cima</span>
                </button>
              </div>

              {/* Lista esercizi */}
              <div className="space-y-3">
                {planFormExercises.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-border-soft bg-surface-3/60 p-3 space-y-2.5 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-2 text-[10px] font-mono text-zinc-400">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={ex.name}
                          onChange={(e) => {
                            const copy = [...planFormExercises];
                            copy[idx] = { ...copy[idx], name: e.target.value };
                            setPlanFormExercises(copy);
                          }}
                          placeholder="Nome esercizio (es. Panca piana, Plank...)"
                          className="rounded-lg border border-border-soft bg-surface-2 px-2.5 py-1 text-xs font-medium text-white focus:outline-none focus:border-blue-500 min-w-[200px]"
                        />
                      </div>

                      {/* Controlli Ordine (Su / Giù) ed Elimina */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveExercise(idx, 'up')}
                          className="rounded p-1 text-zinc-400 hover:text-white disabled:opacity-20"
                          title="Sposta in alto"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === planFormExercises.length - 1}
                          onClick={() => handleMoveExercise(idx, 'down')}
                          className="rounded p-1 text-zinc-400 hover:text-white disabled:opacity-20"
                          title="Sposta in basso"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(idx)}
                          className="rounded p-1 text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors ml-1"
                          title="Rimuovi esercizio"
                        >
                          <IconTrash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Dettagli parametri esercizio */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                      <div>
                        <label className="text-[10px] text-zinc-500">Gruppo muscolare</label>
                        <input
                          type="text"
                          value={ex.muscleGroup}
                          onChange={(e) => {
                            const copy = [...planFormExercises];
                            copy[idx] = { ...copy[idx], muscleGroup: e.target.value };
                            setPlanFormExercises(copy);
                          }}
                          placeholder="Es. Petto, Core"
                          className="w-full rounded-lg border border-border-soft bg-surface-2 px-2 py-1 text-xs text-zinc-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-zinc-500">Serie</label>
                        <input
                          type="number"
                          value={ex.sets}
                          onChange={(e) => {
                            const copy = [...planFormExercises];
                            copy[idx] = { ...copy[idx], sets: parseInt(e.target.value, 10) || 3 };
                            setPlanFormExercises(copy);
                          }}
                          className="w-full rounded-lg border border-border-soft bg-surface-2 px-2 py-1 text-xs text-zinc-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-zinc-500">Ripetizioni o Durata</label>
                        <input
                          type="text"
                          value={ex.reps}
                          onChange={(e) => {
                            const copy = [...planFormExercises];
                            const val = e.target.value;
                            copy[idx] = {
                              ...copy[idx],
                              reps: val,
                              durationSeconds: val.endsWith('s') ? parseInt(val, 10) || null : null,
                            };
                            setPlanFormExercises(copy);
                          }}
                          placeholder="es. 8-10 o 45s"
                          className="w-full rounded-lg border border-border-soft bg-surface-2 px-2 py-1 text-xs text-zinc-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] text-zinc-500">Recupero (sec)</label>
                        <input
                          type="number"
                          value={ex.restSeconds || ''}
                          onChange={(e) => {
                            const copy = [...planFormExercises];
                            copy[idx] = {
                              ...copy[idx],
                              restSeconds: parseInt(e.target.value, 10) || 60,
                            };
                            setPlanFormExercises(copy);
                          }}
                          placeholder="90"
                          className="w-full rounded-lg border border-border-soft bg-surface-2 px-2 py-1 text-xs text-zinc-200"
                        />
                      </div>
                    </div>

                    {/* Immagine o Tutorial URL */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="flex-1">
                        <label className="text-[10px] text-zinc-500">Tutorial YouTube (opzionale)</label>
                        <input
                          type="text"
                          value={ex.youtubeUrl || ''}
                          onChange={(e) => {
                            const copy = [...planFormExercises];
                            copy[idx] = { ...copy[idx], youtubeUrl: e.target.value };
                            setPlanFormExercises(copy);
                          }}
                          placeholder="https://youtube.com/..."
                          className="w-full rounded-lg border border-border-soft bg-surface-2 px-2 py-1 text-xs text-zinc-300"
                        />
                      </div>

                      <div className="shrink-0 flex items-center gap-2 pt-3 sm:pt-0">
                        <label className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-2 px-2.5 py-1 text-xs text-zinc-300 cursor-pointer hover:border-zinc-600">
                          <IconImage className="h-3.5 w-3.5 text-zinc-400" />
                          <span>{ex.imageUrl ? 'Cambia foto' : 'Carica foto'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleExerciseImageUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                        {ex.imageUrl && (
                          <img
                            src={ex.imageUrl}
                            alt="Preview"
                            className="h-7 w-7 rounded object-cover border border-border-soft"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border-soft shrink-0">
              {editingPlanTarget ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm(`Sei sicuro di voler eliminare la scheda "${editingPlanTarget.name}"? L'azione non può essere annullata.`)) {
                      await deletePlan(editingPlanTarget.id);
                      setEditPlanModalOpen(false);
                    }
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-950/20 px-3.5 py-2 text-xs font-medium text-red-400 hover:bg-red-900/30 transition-colors"
                >
                  <IconTrash className="h-3.5 w-3.5" />
                  <span>Elimina scheda</span>
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditPlanModalOpen(false)}
                  className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-400 hover:bg-surface-3 hover:text-zinc-200 transition-colors"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleSavePlanForm}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 active:scale-95 transition-all"
                >
                  Salva Scheda
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. MODALE STORICO SESSIONI REGISTRATE ED ELIMINAZIONE */}
      {historyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={() => setHistoryModalOpen(false)}
          />

          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-border-soft bg-surface-2 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border-soft pb-3">
              <div>
                <h3 className="text-base font-bold text-white">Storico Allenamenti</h3>
                <p className="text-[11px] text-zinc-500">
                  Visualizza o elimina gli allenamenti registrati per sbaglio
                </p>
              </div>
              <button onClick={() => setHistoryModalOpen(false)} className="text-zinc-400 hover:text-white">
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-border-soft/60">
              {sessions.length === 0 ? (
                <p className="py-8 text-center text-xs text-zinc-500">
                  Nessun allenamento registrato per ora.
                </p>
              ) : (
                sessions.map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-white">{s.plan?.name || 'Allenamento'}</p>
                      <p className="text-[11px] text-zinc-400">
                        {new Date(s.date).toLocaleDateString('it-IT', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                      {s.notes && <p className="text-[11px] text-zinc-500 italic">"{s.notes}"</p>}
                    </div>

                    <button
                      onClick={async () => {
                        await deleteSession(s.id);
                      }}
                      className="rounded-lg p-2 text-red-400 hover:bg-red-950/30 hover:text-red-300 transition-colors"
                      title="Elimina questo allenamento registrato"
                    >
                      <IconTrash className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-border-soft">
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-400 hover:bg-surface-3 hover:text-white"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
