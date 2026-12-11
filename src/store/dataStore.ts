// Store dati: carica e gestisce i task via API.
// Le altre entità verranno aggiunte nelle milestone successive.
import { create } from 'zustand';
import { api, ApiError } from '@/lib/api';
import type { Task, LinkInput } from '@/lib/types';
import type {
  WorkoutPlan,
  WorkoutExercise,
  WorkoutSession,
  WorkoutStats,
  CompletedExercise,
  MediaItem,
  MediaPayload,
  ReadingItem,
  ReadingPayload,
  IdeaItem,
  IdeaPayload,
  ReminderItem,
  ReminderPayload,
  ProjectItem,
  ProjectPayload,
  TrashItem,
  TrashEntity,
} from '@/lib/types';
import { useUiStore } from './uiStore';

/** Payload per creare/aggiornare un task con tag e link. */
export interface TaskPayload {
  title?: string;
  description?: string | null;
  priority?: string;
  status?: string;
  list?: string;
  dueDate?: string | null;
  completedAt?: string | null;
  projectId?: string | null;
  tagNames?: string[];
  links?: LinkInput[];
}

interface DataState extends GymState {
  tasks: Task[];
  loading: boolean;
  fetchTasks: () => Promise<void>;
  createTask: (data: TaskPayload) => Promise<void>;
  updateTask: (id: string, data: TaskPayload) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  reorderTasks: (ids: string[]) => Promise<void>;
  // Media
  media: MediaItem[];
  fetchMedia: () => Promise<void>;
  saveMedia: (data: MediaPayload) => Promise<void>;
  deleteMedia: (id: string) => Promise<void>;
  // Letture
  readings: ReadingItem[];
  fetchReadings: () => Promise<void>;
  saveReading: (data: ReadingPayload) => Promise<void>;
  deleteReading: (id: string) => Promise<void>;
  // Idee
  ideas: IdeaItem[];
  fetchIdeas: () => Promise<void>;
  saveIdea: (data: IdeaPayload) => Promise<void>;
  deleteIdea: (id: string) => Promise<void>;
  // Reminder
  reminders: ReminderItem[];
  fetchReminders: () => Promise<void>;
  saveReminder: (data: ReminderPayload) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  // Progetti
  projects: ProjectItem[];
  fetchProjects: () => Promise<void>;
  saveProject: (data: ProjectPayload) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  // Cestino
  trashItems: TrashItem[];
  fetchTrash: () => Promise<void>;
  restoreTrashItem: (entity: TrashEntity, id: string) => Promise<void>;
  permanentlyDeleteTrashItem: (entity: TrashEntity, id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  // Caricamento unificato per Dashboard e statistiche
  fetchAllData: () => Promise<void>;
}

// ---- Palestra ----

interface GymState {
  plans: WorkoutPlan[];
  sessions: WorkoutSession[];
  stats: WorkoutStats;
  loading: boolean;
  fetchGym: () => Promise<void>;
  savePlan: (plan: Partial<WorkoutPlan> & { exercises?: WorkoutExercise[] }) => Promise<void>;
  duplicatePlan: (id: string) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  createSession: (data: {
    planId?: string | null;
    date: string;
    notes?: string | null;
    completed?: CompletedExercise[];
  }) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
}

function handleError(e: unknown) {
  const message =
    e instanceof ApiError ? e.message : 'Errore di connessione al server locale';
  useUiStore.getState().setError(message);
}

export const useDataStore = create<DataState>((set, get) => ({
  tasks: [],
  loading: false,

  fetchTasks: async () => {
    set({ loading: true });
    try {
      const tasks = await api.get<Task[]>('/api/tasks');
      set({ tasks, loading: false });
    } catch (e) {
      handleError(e);
      set({ loading: false });
    }
  },

  createTask: async (data) => {
    try {
      const task = await api.post<Task>('/api/tasks/con-tag', data);
      set({ tasks: [task, ...get().tasks] });
    } catch (e) {
      handleError(e);
    }
  },

  updateTask: async (id, data) => {
    try {
      const task = await api.put<Task>(`/api/tasks/${id}/con-tag`, data);
      set({ tasks: get().tasks.map((t) => (t.id === id ? task : t)) });
    } catch (e) {
      handleError(e);
    }
  },

  deleteTask: async (id) => {
    try {
      await api.delete(`/api/tasks/${id}`);
      set({ tasks: get().tasks.filter((t) => t.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  reorderTasks: async (ids) => {
    // Aggiornamento ottimista dell'ordine locale, poi persistenza
    const pos = new Map(ids.map((id, i) => [id, i]));
    set({ tasks: get().tasks.map((t) => ({ ...t, order: pos.get(t.id) ?? t.order })) });
    try {
      await api.put('/api/tasks/riordino', { ids });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Palestra ----

  plans: [],
  sessions: [],
  stats: { settimana: 0, mese: 0 },

  fetchGym: async () => {
    set({ loading: true });
    try {
      const [plans, sessions, stats] = await Promise.all([
        api.get<WorkoutPlan[]>('/api/workout-plans'),
        api.get<WorkoutSession[]>('/api/workout-sessions'),
        api.get<WorkoutStats>('/api/workout-stats'),
      ]);
      set({ plans, sessions, stats, loading: false });
    } catch (e) {
      handleError(e);
      set({ loading: false });
    }
  },

  savePlan: async (plan) => {
    try {
      const saved = await api.post<WorkoutPlan>('/api/workout-plans', plan);
      set((s) => ({
        plans: plan.id
          ? s.plans.map((p) => (p.id === plan.id ? saved : p))
          : [saved, ...s.plans],
      }));
    } catch (e) {
      handleError(e);
    }
  },

  duplicatePlan: async (id) => {
    try {
      const copy = await api.post<WorkoutPlan>(`/api/workout-plans/${id}/duplica`, {});
      set({ plans: [copy, ...get().plans] });
    } catch (e) {
      handleError(e);
    }
  },

  deletePlan: async (id) => {
    try {
      await api.delete(`/api/workout-plans/${id}`);
      set({ plans: get().plans.filter((p) => p.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  createSession: async (data) => {
    try {
      const session = await api.post<WorkoutSession>('/api/workout-sessions', data);
      set({ sessions: [session, ...get().sessions] });
      // Aggiorna le statistiche dopo una nuova sessione
      const stats = await api.get<WorkoutStats>('/api/workout-stats');
      set({ stats });
    } catch (e) {
      handleError(e);
    }
  },

  deleteSession: async (id) => {
    try {
      await api.delete(`/api/workout-sessions/${id}`);
      set({ sessions: get().sessions.filter((s) => s.id !== id) });
      const stats = await api.get<WorkoutStats>('/api/workout-stats');
      set({ stats });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Media ----

  media: [],

  fetchMedia: async () => {
    try {
      const media = await api.get<MediaItem[]>('/api/media');
      set({ media });
    } catch (e) {
      handleError(e);
    }
  },

  saveMedia: async (data) => {
    try {
      const saved = await api.post<MediaItem>('/api/media', data);
      set((s) => ({
        media: data.id ? s.media.map((m) => (m.id === data.id ? saved : m)) : [saved, ...s.media],
      }));
    } catch (e) {
      handleError(e);
    }
  },

  deleteMedia: async (id) => {
    try {
      await api.delete(`/api/media/${id}`);
      set({ media: get().media.filter((m) => m.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Letture ----

  readings: [],

  fetchReadings: async () => {
    try {
      const readings = await api.get<ReadingItem[]>('/api/readings');
      set({ readings });
    } catch (e) {
      handleError(e);
    }
  },

  saveReading: async (data) => {
    try {
      const saved = await api.post<ReadingItem>('/api/readings', data);
      set((s) => ({
        readings: data.id
          ? s.readings.map((r) => (r.id === data.id ? saved : r))
          : [saved, ...s.readings],
      }));
    } catch (e) {
      handleError(e);
    }
  },

  deleteReading: async (id) => {
    try {
      await api.delete(`/api/readings/${id}`);
      set({ readings: get().readings.filter((r) => r.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Idee ----

  ideas: [],

  fetchIdeas: async () => {
    try {
      const ideas = await api.get<IdeaItem[]>('/api/ideas');
      set({ ideas });
    } catch (e) {
      handleError(e);
    }
  },

  saveIdea: async (data) => {
    try {
      const saved = await api.post<IdeaItem>('/api/ideas', data);
      set((s) => ({
        ideas: data.id ? s.ideas.map((i) => (i.id === data.id ? saved : i)) : [saved, ...s.ideas],
      }));
    } catch (e) {
      handleError(e);
    }
  },

  deleteIdea: async (id) => {
    try {
      await api.delete(`/api/ideas/${id}`);
      set({ ideas: get().ideas.filter((i) => i.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Reminder ----

  reminders: [],

  fetchReminders: async () => {
    try {
      const reminders = await api.get<ReminderItem[]>('/api/reminders');
      set({ reminders });
    } catch (e) {
      handleError(e);
    }
  },

  saveReminder: async (data) => {
    try {
      const saved = await api.post<ReminderItem>('/api/reminders', data);
      set((s) => ({
        reminders: data.id
          ? s.reminders.map((r) => (r.id === data.id ? saved : r))
          : [saved, ...s.reminders],
      }));
    } catch (e) {
      handleError(e);
    }
  },

  deleteReminder: async (id) => {
    try {
      await api.delete(`/api/reminders/${id}`);
      set({ reminders: get().reminders.filter((r) => r.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Progetti ----

  projects: [],

  fetchProjects: async () => {
    try {
      const projects = await api.get<ProjectItem[]>('/api/projects');
      set({ projects });
    } catch (e) {
      handleError(e);
    }
  },

  saveProject: async (data) => {
    try {
      const saved = await api.post<ProjectItem>('/api/projects', data);
      set((s) => ({
        projects: data.id
          ? s.projects.map((p) => (p.id === data.id ? saved : p))
          : [saved, ...s.projects],
      }));
    } catch (e) {
      handleError(e);
    }
  },

  deleteProject: async (id) => {
    try {
      await api.delete(`/api/projects/${id}`);
      set({ projects: get().projects.filter((p) => p.id !== id) });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Cestino ----

  trashItems: [],

  fetchTrash: async () => {
    set({ loading: true });
    try {
      const trashItems = await api.get<TrashItem[]>('/api/cestino');
      set({ trashItems, loading: false });
    } catch (e) {
      handleError(e);
      set({ loading: false });
    }
  },

  restoreTrashItem: async (entity, id) => {
    try {
      const endpointMap: Record<TrashEntity, string> = {
        task: `/api/tasks/${id}/ripristina`,
        media: `/api/media/${id}/ripristina`,
        reading: `/api/readings/${id}/ripristina`,
        idea: `/api/ideas/${id}/ripristina`,
        reminder: `/api/reminders/${id}/ripristina`,
        project: `/api/projects/${id}/ripristina`,
        workoutPlan: `/api/workout-plans/${id}/ripristina`,
      };
      const url = endpointMap[entity];
      if (url) {
        await api.post(url, {});
        set({
          trashItems: get().trashItems.filter((item) => !(item.id === id && item.entity === entity)),
        });
      }
    } catch (e) {
      handleError(e);
    }
  },

  permanentlyDeleteTrashItem: async (entity, id) => {
    try {
      await api.delete(`/api/cestino/${entity}/${id}`);
      set({
        trashItems: get().trashItems.filter((item) => !(item.id === id && item.entity === entity)),
      });
    } catch (e) {
      handleError(e);
    }
  },

  emptyTrash: async () => {
    try {
      await api.post('/api/cestino/svuota', {});
      set({ trashItems: [] });
    } catch (e) {
      handleError(e);
    }
  },

  // ---- Caricamento unificato per Dashboard ----

  fetchAllData: async () => {
    set({ loading: true });
    try {
      await Promise.all([
        get().fetchTasks(),
        get().fetchGym(),
        get().fetchMedia(),
        get().fetchReadings(),
        get().fetchIdeas(),
        get().fetchReminders(),
        get().fetchProjects(),
      ]);
    } finally {
      set({ loading: false });
    }
  },
}));
