import { useEffect, useState, useMemo, useRef } from 'react';
import { useDataStore } from '@/store/dataStore';
import { useUiStore } from '@/store/uiStore';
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
} from '@/components/common/Icons';
import type { WorkoutPlan } from '@/lib/types';

// Schede dimostrative predefinite conformi al design di Figma
const INITIAL_FIGMA_PLANS: WorkoutPlan[] = [
  {
    id: 'plan-spinta',
    name: 'Spinta',
    notes: 'Petto-Tricipiti',
    createdAt: new Date().toISOString(),
    exercises: [
      {
        id: 'e1',
        name: 'Panca piana bilanciere',
        muscleGroup: 'Bilanciere · Petto',
        sets: 4,
        reps: '8-10',
        weight: 60,
        restSeconds: 90,
        youtubeUrl: 'https://youtube.com',
      },
      {
        id: 'e2',
        name: 'Distensioni manubri inclinata',
        muscleGroup: 'Manubri · Petto alto',
        sets: 3,
        reps: '10-12',
        weight: 22,
        restSeconds: 90,
        youtubeUrl: 'https://youtube.com',
      },
      {
        id: 'e3',
        name: 'Shoulder press',
        muscleGroup: 'Manubri · Spalle',
        sets: 3,
        reps: '10',
        weight: 16,
        restSeconds: 90,
        youtubeUrl: 'https://youtube.com',
      },
      {
        id: 'e4',
        name: 'Alzate laterali',
        muscleGroup: 'Manubri · Deltoidi',
        sets: 3,
        reps: '12-15',
        weight: 8,
        restSeconds: 60,
        youtubeUrl: 'https://youtube.com',
      },
      {
        id: 'e5',
        name: 'Push-down al cavo',
        muscleGroup: 'Cavo · Tricipiti',
        sets: 3,
        reps: '12-15',
        weight: 20,
        restSeconds: 60,
        youtubeUrl: 'https://youtube.com',
      },
    ],
  },
  {
    id: 'plan-trazione',
    name: 'Trazione',
    notes: 'Dorso-Bicipiti',
    createdAt: new Date().toISOString(),
    exercises: [
      {
        id: 'e6',
        name: 'Lat machine presa larga',
        muscleGroup: 'Cavo · Dorso',
        sets: 4,
        reps: '8-10',
        weight: 55,
        restSeconds: 90,
      },
      {
        id: 'e7',
        name: 'Pulley basso',
        muscleGroup: 'Cavo · Dorso',
        sets: 3,
        reps: '10',
        weight: 45,
        restSeconds: 90,
      },
      {
        id: 'e8',
        name: 'Rematore manubrio',
        muscleGroup: 'Manubri · Dorso',
        sets: 3,
        reps: '10',
        weight: 20,
        restSeconds: 90,
      },
      {
        id: 'e9',
        name: 'Face pull',
        muscleGroup: 'Cavo · Spalle post.',
        sets: 3,
        reps: '15',
        weight: 15,
        restSeconds: 60,
      },
      {
        id: 'e10',
        name: 'Curl bilanciere',
        muscleGroup: 'Bilanciere · Bicipiti',
        sets: 3,
        reps: '10',
        weight: 25,
        restSeconds: 60,
      },
      {
        id: 'e11',
        name: 'Hammer curl',
        muscleGroup: 'Manubri · Braccia',
        sets: 3,
        reps: '12',
        weight: 12,
        restSeconds: 60,
      },
    ],
  },
  {
    id: 'plan-gambe',
    name: 'Gambe',
    notes: 'Quadricipiti-Femorali',
    createdAt: new Date().toISOString(),
    exercises: [
      {
        id: 'e12',
        name: 'Squat bilanciere',
        muscleGroup: 'Bilanciere · Gambe',
        sets: 4,
        reps: '6-8',
        weight: 80,
        restSeconds: 120,
      },
      {
        id: 'e13',
        name: 'Leg press 45°',
        muscleGroup: 'Macchina · Quadricipiti',
        sets: 3,
        reps: '10',
        weight: 140,
        restSeconds: 90,
      },
      {
        id: 'e14',
        name: 'Leg extension',
        muscleGroup: 'Macchina · Quadricipiti',
        sets: 3,
        reps: '12',
        weight: 40,
        restSeconds: 60,
      },
      {
        id: 'e15',
        name: 'Leg curl sdraiato',
        muscleGroup: 'Macchina · Femorali',
        sets: 3,
        reps: '10',
        weight: 35,
        restSeconds: 60,
      },
      {
        id: 'e16',
        name: 'Hip thrust',
        muscleGroup: 'Bilanciere · Glutei',
        sets: 3,
        reps: '10',
        weight: 90,
        restSeconds: 90,
      },
      {
        id: 'e17',
        name: 'Calf raise in piedi',
        muscleGroup: 'Macchina · Polpacci',
        sets: 4,
        reps: '15',
        weight: 50,
        restSeconds: 45,
      },
    ],
  },
];

interface LiveSetState {
  weight: number;
  reps: number;
  done: boolean;
}

export function GymPage() {
  const {
    plans,
    sessions,
    stats,
    fetchGym,
    savePlan,
    createSession,
  } = useDataStore();
  const setError = useUiStore((s) => s.setError);

  // Scheda attualmente selezionata nella vista
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan-spinta');

  // Modale Sessione Live
  const [liveSessionOpen, setLiveSessionOpen] = useState(false);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [exerciseSetsState, setExerciseSetsState] = useState<Record<string, LiveSetState[]>>({});
  const [sessionNotes, setSessionNotes] = useState('Scapole addotte. Movimento lento e controllato.');

  // Cronometro sessione live (Elapsed time)
  const [sessionElapsedSeconds, setSessionElapsedSeconds] = useState(1122); // 18:42 default
  const sessionTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer Recupero Flottante (Rest Timer)
  const [restSecondsLeft, setRestSecondsLeft] = useState(90);
  const [restTimerRunning, setRestTimerRunning] = useState(false);
  const restTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Modale Nuova Scheda
  const [createPlanModalOpen, setCreatePlanModalOpen] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanNotes, setNewPlanNotes] = useState('');

  useEffect(() => {
    fetchGym().catch(() => setError('Impossibile caricare i dati palestra'));
  }, [fetchGym, setError]);

  // Lista schede disponibili (database o fallback mockup)
  const allPlans = useMemo<WorkoutPlan[]>(() => {
    return plans.length > 0 ? plans : INITIAL_FIGMA_PLANS;
  }, [plans]);

  // Scheda attiva visualizzata
  const activePlan = useMemo<WorkoutPlan>(() => {
    return allPlans.find((p) => p.id === selectedPlanId) || allPlans[0] || INITIAL_FIGMA_PLANS[0];
  }, [allPlans, selectedPlanId]);

  // Calcolo totale serie della scheda attiva
  const totalSets = useMemo(() => {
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

  // Timer Recupero (Conto alla rovescia)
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

  // Avvio Sessione Live
  const handleStartSession = (plan: WorkoutPlan) => {
    setSelectedPlanId(plan.id);
    setCurrentExerciseIndex(0);

    // Inizializza le serie per ogni esercizio
    const initialState: Record<string, LiveSetState[]> = {};
    plan.exercises.forEach((ex) => {
      const setsCount = ex.sets || 4;
      const initialWeight = ex.weight || 60;
      let initialReps = 10;
      if (ex.reps.includes('-')) {
        const parts = ex.reps.split('-');
        initialReps = parseInt(parts[0], 10) || 10;
      } else {
        initialReps = parseInt(ex.reps, 10) || 10;
      }

      initialState[ex.name] = Array.from({ length: setsCount }).map((_, i) => ({
        weight: initialWeight,
        reps: i >= 2 ? Math.max(6, initialReps - 2) : initialReps,
        done: i < 2, // primi 2 già spuntati come da Figma
      }));
    });

    setExerciseSetsState(initialState);
    setSessionElapsedSeconds(1122); // 18:42
    setRestSecondsLeft(90);
    setRestTimerRunning(false);
    setLiveSessionOpen(true);
  };

  // Toggle singola serie (Spunta Fatto)
  const handleToggleSet = (exerciseName: string, setIndex: number) => {
    setExerciseSetsState((prev) => {
      const exerciseSets = prev[exerciseName] ? [...prev[exerciseName]] : [];
      if (!exerciseSets[setIndex]) return prev;
      const nextDone = !exerciseSets[setIndex].done;
      exerciseSets[setIndex] = { ...exerciseSets[setIndex], done: nextDone };

      // Se appena completata, avvia automaticamente il timer di recupero
      if (nextDone) {
        const currentEx = activePlan.exercises.find((e) => e.name === exerciseName);
        const rest = currentEx?.restSeconds || 90;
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

  // Modifica ripetizioni
  const handleChangeReps = (exerciseName: string, setIndex: number, newReps: number) => {
    setExerciseSetsState((prev) => {
      const exerciseSets = prev[exerciseName] ? [...prev[exerciseName]] : [];
      if (!exerciseSets[setIndex]) return prev;
      exerciseSets[setIndex] = { ...exerciseSets[setIndex], reps: Math.max(0, newReps) };
      return { ...prev, [exerciseName]: exerciseSets };
    });
  };

  // Salva sessione completata
  const handleCompleteSession = async () => {
    if (activePlan) {
      await createSession({
        planId: activePlan.id.startsWith('plan-') ? undefined : activePlan.id,
        date: new Date().toISOString(),
        notes: sessionNotes.trim() || null,
      });
    }
    setLiveSessionOpen(false);
  };

  // Esercizio corrente nella modale live
  const currentLiveExercise = activePlan.exercises[currentExerciseIndex] || activePlan.exercises[0];
  const currentSets =
    currentLiveExercise && exerciseSetsState[currentLiveExercise.name]
      ? exerciseSetsState[currentLiveExercise.name]
      : Array.from({ length: currentLiveExercise?.sets || 4 }).map(() => ({
          weight: currentLiveExercise?.weight || 60,
          reps: 10,
          done: false,
        }));

  // Formatta secondi MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Crea nuova scheda
  const handleSaveNewPlan = async () => {
    if (!newPlanName.trim()) return;
    await savePlan({
      name: newPlanName.trim(),
      notes: newPlanNotes.trim() || null,
      exercises: [
        {
          name: 'Esercizio base',
          muscleGroup: 'Petto',
          sets: 3,
          reps: '10',
          weight: 50,
          restSeconds: 90,
        },
      ],
    });
    setNewPlanName('');
    setNewPlanNotes('');
    setCreatePlanModalOpen(false);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      {/* 1. HEADER SEZIONE PALESTRA */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Palestra</h1>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            Allenati con intenzione. I progressi arrivano una serie alla volta.
          </p>
        </div>

        <button
          onClick={() => setCreatePlanModalOpen(true)}
          className="flex items-center gap-2 rounded-lg border border-border-soft bg-surface-2 px-3.5 py-2 text-xs font-medium text-zinc-300 shadow-sm transition-all hover:bg-surface-3 hover:text-white hover:border-zinc-700 active:scale-95"
        >
          <IconPlus className="h-3.5 w-3.5 stroke-[2.5]" />
          <span>Nuova scheda</span>
        </button>
      </div>

      {/* 2. RIGA CAROSELLO SCHEDE (3 Schede affiancate) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {allPlans.slice(0, 3).map((plan, index) => {
          const isSelected = plan.id === activePlan.id;
          const letter = String.fromCharCode(65 + index); // A, B, C
          const isTodaySplit = index === 0; // Scheda A è oggi nello screenshot

          // Estrai tag muscolari distinti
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
                {isTodaySplit ? (
                  <span className="rounded bg-blue-900/50 border border-blue-500/30 px-2 py-0.5 text-[10px] font-bold text-blue-400">
                    OGGI
                  </span>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    className="text-zinc-500 hover:text-zinc-300"
                  >
                    <IconDotsHorizontal className="h-4 w-4" />
                  </button>
                )}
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
                  <span>~{plan.exercises.length * 11 || 55} min</span>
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
            <h2 className="text-lg font-bold text-white tracking-tight">
              {activePlan.name} {activePlan.notes ? `/ ${activePlan.notes}` : ''}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {activePlan.exercises.length} esercizi · {totalSets} serie · Riposa bene, mantieni il
              controllo.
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
                <th className="py-3 px-3">Serie × Rip.</th>
                <th className="py-3 px-3">Carico</th>
                <th className="py-3 px-3">Recupero</th>
                <th className="py-3 px-2 text-right">Tutorial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft/40">
              {activePlan.exercises.map((ex, idx) => {
                const isFirst = idx === 0;
                return (
                  <tr
                    key={ex.id || ex.name}
                    className={`transition-colors hover:bg-surface-3/40 ${
                      isFirst ? 'bg-blue-600/10' : ''
                    }`}
                  >
                    {/* Numero */}
                    <td className="py-3.5 px-2 font-mono text-zinc-500 text-[11px]">{idx + 1}</td>

                    {/* Nome & Gruppo */}
                    <td className="py-3.5 px-3 min-w-[180px]">
                      <p className="font-semibold text-zinc-100">{ex.name}</p>
                      <p className="text-[11px] text-zinc-500">{ex.muscleGroup}</p>
                    </td>

                    {/* Serie x Rip */}
                    <td className="py-3.5 px-3 font-medium text-zinc-300">
                      {ex.sets} × {ex.reps}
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

      {/* 4. RIGA KPI STATS INFERIORE (3 Card statistiche) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Stat 1: Gym Streak */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconFire className="h-4 w-4 text-orange-400" />
            <span>Gym streak</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">
              {stats.settimana > 0 ? (stats.settimana >= 4 ? 7 : stats.settimana * 2 + 1) : 7} giorni
            </span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">La costanza è il tuo miglior risultato.</p>
        </div>

        {/* Stat 2: Ultima Sessione */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconClock className="h-4 w-4 text-blue-400" />
            <span>Ultima sessione</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">52 min</span>
          </div>
          <p className="mt-2 text-[11px] text-zinc-500">
            {sessions.length > 0 && sessions[0].plan?.name
              ? `Recente · ${sessions[0].plan.name}`
              : 'Ieri · Scheda B - Trazione'}
          </p>
        </div>

        {/* Stat 3: Volume Allenamento */}
        <div className="rounded-2xl border border-border-soft bg-surface-2 p-5 transition-all">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <IconTrendingUp className="h-4 w-4 text-emerald-400" />
            <span>Volume ultima Spinta</span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white">6.120 kg</span>
          </div>
          <p className="mt-2 text-[11px] font-medium text-emerald-400">
            +6% rispetto alla sessione precedente
          </p>
        </div>
      </div>

      {/* 5. FOOTER NOTE */}
      <div className="flex flex-col gap-2 pt-2 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between border-t border-border-soft/60">
        <div>Il tuo ritmo. I tuoi progressi.</div>
        <div>Dati salvati in locale · Solo per te</div>
      </div>

      {/* 6. MODALE SESSIONE LIVE (Logger Interattivo) */}
      {liveSessionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={() => setLiveSessionOpen(false)}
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
                  onClick={() => setLiveSessionOpen(false)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-surface-3 hover:text-white transition-colors"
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
                    {currentLiveExercise?.sets} serie × {currentLiveExercise?.reps} rip. · Target{' '}
                    {currentLiveExercise?.weight || 60} kg · Recupero{' '}
                    {currentLiveExercise?.restSeconds || 90}s
                  </p>
                </div>

                {currentLiveExercise?.youtubeUrl && (
                  <a
                    href={currentLiveExercise.youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-red-900/40 bg-red-950/20 px-3 py-1.5 text-xs font-medium text-red-400 hover:bg-red-950/40 transition-colors"
                  >
                    <IconPlay className="h-3 w-3 fill-current" />
                    <span>Guarda tutorial</span>
                  </a>
                )}
              </div>

              {/* Selettore rapido esercizi */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {activePlan.exercises.map((ex, idx) => (
                  <button
                    key={ex.name}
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
                      <th className="py-2.5 px-3 text-center">Rip.</th>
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
                          {currentLiveExercise?.weight || 60} kg × 10
                        </td>

                        {/* Modifica Carico (- / +) */}
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => handleChangeWeight(currentLiveExercise.name, idx, -2.5)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-soft bg-surface-2 text-zinc-300 hover:border-zinc-600 active:scale-95"
                            >
                              -
                            </button>
                            <span className="w-12 text-center font-semibold text-white">
                              {s.weight}
                            </span>
                            <button
                              onClick={() => handleChangeWeight(currentLiveExercise.name, idx, 2.5)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border-soft bg-surface-2 text-zinc-300 hover:border-zinc-600 active:scale-95"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Ripetizioni */}
                        <td className="py-2.5 px-3 text-center">
                          <input
                            type="number"
                            value={s.reps}
                            onChange={(e) =>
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
                            onClick={() => handleToggleSet(currentLiveExercise.name, idx)}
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
              <span className="text-[11px] text-zinc-500">
                Le tue serie restano salvate in questa sessione.
              </span>

              <button
                onClick={handleCompleteSession}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 active:scale-95 transition-all"
              >
                <span>Chiudi registro</span>
                <span>→</span>
              </button>
            </div>
          </div>

          {/* 7. WIDGET FLOTTANTE TIMER DI RECUPERO (In basso a destra) */}
          <div className="fixed bottom-6 right-6 z-50 flex flex-col items-center justify-between rounded-2xl border border-blue-500/30 bg-surface-2/95 p-4 shadow-2xl backdrop-blur-md w-44 space-y-2 select-none">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-400">
              <IconClock className="h-3 w-3" />
              <span>RECUPERO</span>
            </div>

            <div className="text-3xl font-black font-mono tracking-tight text-white">
              {formatTime(restSecondsLeft)}
            </div>

            <span className="text-[10px] text-zinc-500">
              {restTimerRunning ? 'In corso...' : 'Timer in pausa'}
            </span>

            <button
              onClick={() => {
                setRestSecondsLeft(90);
                setRestTimerRunning(!restTimerRunning);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-border-soft bg-surface-3 py-1.5 text-[10px] font-medium text-zinc-300 hover:text-white hover:border-zinc-600 transition-colors"
            >
              <span>↺</span>
              <span>90s tra le serie</span>
            </button>
          </div>
        </div>
      )}

      {/* 8. MODALE CREA NUOVA SCHEDA */}
      {createPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
            onClick={() => setCreatePlanModalOpen(false)}
          />

          <div className="relative z-10 w-full max-w-md rounded-2xl border border-border-soft bg-surface-2 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border-soft pb-3">
              <h3 className="text-base font-bold text-white">Nuova Scheda Allenamento</h3>
              <button
                onClick={() => setCreatePlanModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <IconClose className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                  Nome scheda
                </label>
                <input
                  type="text"
                  value={newPlanName}
                  onChange={(e) => setNewPlanName(e.target.value)}
                  placeholder="Es. Spinta, Gambe, Upper Body..."
                  autoFocus
                  className="w-full rounded-xl border border-border-soft bg-surface-3 px-3.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                  Gruppi muscolari / Note
                </label>
                <input
                  type="text"
                  value={newPlanNotes}
                  onChange={(e) => setNewPlanNotes(e.target.value)}
                  placeholder="Es. Petto-Tricipiti, Quadricipiti-Femorali..."
                  className="w-full rounded-xl border border-border-soft bg-surface-3 px-3.5 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-soft">
              <button
                onClick={() => setCreatePlanModalOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-medium text-zinc-400 hover:bg-surface-3 hover:text-zinc-200 transition-colors"
              >
                Annulla
              </button>
              <button
                onClick={handleSaveNewPlan}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/30 hover:bg-blue-500 active:scale-95 transition-all"
              >
                Crea Scheda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
