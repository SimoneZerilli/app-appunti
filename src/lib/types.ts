// Tipi condivisi del dominio MyLife Hub

export type Priorita = 'bassa' | 'media' | 'alta';
export type StatoTask = 'da_fare' | 'in_corso' | 'completata';
export type ListaTask = 'oggi' | 'backlog';

export interface LinkItem {
  id: string;
  url: string;
  label?: string | null;
  kind: 'youtube' | 'instagram' | 'generico';
  taskId?: string | null;
  ideaId?: string | null;
  mediaId?: string | null;
  readingId?: string | null;
  projectId?: string | null;
}

/** Payload per creare/aggiornare i link di un elemento. */
export interface LinkInput {
  url: string;
  label?: string | null;
}

export interface TagItem {
  id: string;
  name: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  priority: Priorita;
  status: StatoTask;
  list: ListaTask;
  dueDate?: string | null;
  completedAt?: string | null;
  order: number;
  tags: TagItem[];
  links: LinkItem[];
  projectId?: string | null;
  project?: { id: string; name: string } | null;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Media {
  id: string;
  title: string;
  type: 'film' | 'serie' | 'anime';
  status: 'da_vedere' | 'in_corso' | 'completato';
  rating?: number | null;
  platform?: string | null;
  notes?: string | null;
  coverUrl?: string | null;
  completedAt?: string | null;
  links: LinkItem[];
  deletedAt?: string | null;
  createdAt: string;
}

export interface Reading {
  id: string;
  title: string;
  author?: string | null;
  type: 'libro' | 'manga';
  status: 'da_leggere' | 'in_corso' | 'completato';
  totalPages?: number | null;
  currentPage?: number | null;
  rating?: number | null;
  notes?: string | null;
  coverUrl?: string | null;
  completedAt?: string | null;
  links: LinkItem[];
  deletedAt?: string | null;
  createdAt: string;
}

export interface Idea {
  id: string;
  title: string;
  content?: string | null;
  category?: string | null;
  status: 'bozza' | 'da_esplorare' | 'archiviata';
  tags: TagItem[];
  links: LinkItem[];
  deletedAt?: string | null;
  createdAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  description?: string | null;
  dueAt: string;
  recurrence: 'mai' | 'giornaliera' | 'settimanale' | 'mensile';
  status: 'attivo' | 'completato' | 'scaduto';
  completedAt?: string | null;
  deletedAt?: string | null;
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string | null;
  status: 'idea' | 'in_corso' | 'in_pausa' | 'completato' | 'abbandonato';
  dueDate?: string | null;
  notes?: string | null;
  links: LinkItem[];
  tasks?: Task[];
  deletedAt?: string | null;
  createdAt: string;
}

/** Rileva il tipo di link dall'URL. */
export function detectLinkKind(url: string): LinkItem['kind'] {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
  if (/instagram\.com/i.test(url)) return 'instagram';
  return 'generico';
}

// ---- Palestra ----

export interface WorkoutExercise {
  id?: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weight?: number | null;
  restSeconds?: number | null;
  durationSeconds?: number | null;
  imageUrl?: string | null;
  notes?: string | null;
  youtubeUrl?: string | null;
  order?: number;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  notes?: string | null;
  exercises: WorkoutExercise[];
  createdAt: string;
}

export interface WorkoutSession {
  id: string;
  planId?: string | null;
  plan?: { name: string } | null;
  date: string;
  notes?: string | null;
  completedJson?: string | null;
  createdAt: string;
}

export interface WorkoutStats {
  settimana: number;
  mese: number;
}

/** Struttura di un esercizio completato nel registro. */
export interface CompletedExercise {
  name: string;
  sets: number;
  weight?: number | null;
  done: boolean;
}

// ---- Media ----

export interface MediaItem {
  id: string;
  title: string;
  type: 'film' | 'serie' | 'anime';
  status: 'da_vedere' | 'in_corso' | 'completato';
  rating?: number | null;
  platform?: string | null;
  notes?: string | null;
  coverUrl?: string | null;
  completedAt?: string | null;
  links?: LinkItem[];
  createdAt: string;
}

export interface MediaPayload {
  id?: string;
  title: string;
  type?: string;
  status?: string;
  rating?: number | string | null;
  platform?: string | null;
  notes?: string | null;
  coverUrl?: string | null;
}

// ---- Letture ----

export interface ReadingItem {
  id: string;
  title: string;
  author?: string | null;
  type: 'libro' | 'manga';
  status: 'da_leggere' | 'in_corso' | 'completato';
  totalPages?: number | null;
  currentPage?: number | null;
  rating?: number | null;
  notes?: string | null;
  coverUrl?: string | null;
  completedAt?: string | null;
  links?: LinkItem[];
  createdAt: string;
}

export interface ReadingPayload {
  id?: string;
  title: string;
  author?: string | null;
  type?: string;
  status?: string;
  totalPages?: number | string | null;
  currentPage?: number | string | null;
  rating?: number | string | null;
  notes?: string | null;
  coverUrl?: string | null;
}

// ---- Idee ----

export interface IdeaItem {
  id: string;
  title: string;
  content?: string | null;
  category?: string | null;
  status: 'bozza' | 'da_esplorare' | 'archiviata';
  tags?: TagItem[];
  links?: LinkItem[];
  createdAt: string;
}

export interface IdeaPayload {
  id?: string;
  title: string;
  content?: string | null;
  category?: string | null;
  status?: string;
  tagNames?: string[];
  links?: LinkInput[];
}

// ---- Reminder ----

export interface ReminderItem {
  id: string;
  title: string;
  description?: string | null;
  dueAt: string;
  recurrence: 'mai' | 'giornaliera' | 'settimanale' | 'mensile';
  status: 'attivo' | 'completato' | 'scaduto';
  completedAt?: string | null;
  createdAt: string;
}

export interface ReminderPayload {
  id?: string;
  title: string;
  description?: string | null;
  dueAt: string;
  recurrence?: string;
  status?: string;
}

// ---- Progetti ----

export interface ProjectItem {
  id: string;
  name: string;
  description?: string | null;
  status: 'idea' | 'in_corso' | 'in_pausa' | 'completato' | 'abbandonato';
  dueDate?: string | null;
  notes?: string | null;
  links?: LinkItem[];
  tasks?: Task[];
  createdAt: string;
}

export interface ProjectPayload {
  id?: string;
  name: string;
  description?: string | null;
  status?: string;
  dueDate?: string | null;
  notes?: string | null;
  links?: LinkInput[];
}

/**
 * Estrae l'ID video da un URL YouTube e restituisce l'URL embed
 * per l'anteprima sicura (youtube-nocookie). Null se non è YouTube.
 */
export function youtubeEmbedUrl(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  }
  return null;
}

// ---- Cestino ----

export type TrashEntity =
  | 'task'
  | 'media'
  | 'reading'
  | 'idea'
  | 'reminder'
  | 'project'
  | 'workoutPlan';

export interface TrashItem {
  id: string;
  entity: TrashEntity;
  title?: string;
  name?: string;
  description?: string | null;
  deletedAt: string;
  createdAt: string;
  type?: string;
  status?: string;
}

// ---- Ricerca Globale ----

export interface SearchResult {
  id: string;
  type: 'task' | 'project' | 'idea' | 'media' | 'reading' | 'reminder' | 'gym';
  title: string;
  subtitle?: string;
  path: string;
}
