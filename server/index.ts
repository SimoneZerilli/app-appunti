import express from 'express';
import cors from 'cors';
import os from 'node:os';
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Router CRUD generico per le entità "piatte" (task, media, letture, idee,
// reminder, progetti): lista, dettaglio, creazione, modifica, cancellazione
// soft (cestino) e ripristino.
// `include` permette di specificare le relazioni da includere (default: links;
// per task e idea passare anche tags; per project passare tasks).
export function crudRouter(model: string, include: Record<string, any> = { links: true }) {
  const router = express.Router();
  const db = (prisma as unknown as Record<string, any>)[model];

  router.get('/', async (_req, res) => {
    try {
      const items = await db.findMany({
        where: { deletedAt: null },
        include,
        orderBy: { createdAt: 'desc' },
      });
      res.json(items);
    } catch (e) {
      res.status(500).json({ message: 'Errore caricamento dati', error: String(e) });
    }
  });

  router.get('/:id', async (req, res) => {
    try {
      const item = await db.findUnique({
        where: { id: req.params.id },
        include,
      });
      if (!item) return res.status(404).json({ message: 'Elemento non trovato' });
      res.json(item);
    } catch (e) {
      res.status(500).json({ message: 'Errore caricamento elemento', error: String(e) });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const item = await db.create({ data: req.body });
      res.status(201).json(item);
    } catch (e) {
      res.status(400).json({ message: 'Dati non validi', error: String(e) });
    }
  });

  router.put('/:id', async (req, res) => {
    try {
      const item = await db.update({ where: { id: req.params.id }, data: req.body });
      res.json(item);
    } catch (e) {
      res.status(400).json({ message: 'Aggiornamento non riuscito', error: String(e) });
    }
  });

  // Cestino: cancellazione soft
  router.delete('/:id', async (req, res) => {
    try {
      const item = await db.update({
        where: { id: req.params.id },
        data: { deletedAt: new Date() },
      });
      res.json(item);
    } catch (e) {
      res.status(400).json({ message: 'Eliminazione non riuscita', error: String(e) });
    }
  });

  // Ripristino dal cestino
  router.post('/:id/ripristina', async (req, res) => {
    try {
      const item = await db.update({
        where: { id: req.params.id },
        data: { deletedAt: null },
      });
      res.json(item);
    } catch (e) {
      res.status(400).json({ message: 'Ripristino non riuscito', error: String(e) });
    }
  });

  return router;
}

// ---- Task: gestione tag e link (registrate PRIMA del router CRUD generico,
// altrimenti le route parametriche /:id catturano questi percorsi) ----

/** Crea o collega i tag per nome e restituisce gli id. */
async function resolveTagIds(names: string[]) {
  const ids: string[] = [];
  for (const name of names) {
    const clean = String(name).trim();
    if (!clean) continue;
    const tag = await prisma.tag.upsert({
      where: { name: clean },
      update: {},
      create: { name: clean },
    });
    ids.push(tag.id);
  }
  return ids;
}

/** Prepara i dati nested per tag e link a partire dal body della richiesta. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function buildNestedData(body: any) {
  const data: any = {};
  if (Array.isArray(body.tagNames)) {
    data.tags = { connect: (await resolveTagIds(body.tagNames)).map((id) => ({ id })) };
    delete body.tagNames;
  }
  if (Array.isArray(body.links)) {
    data.links = {
      create: body.links.map((l: { url: string; label?: string }) => ({
        url: l.url,
        label: l.label ?? null,
        kind: detectKind(l.url),
      })),
    };
    delete body.links;
  }
  if ('projectId' in body && (!body.projectId || body.projectId === '')) {
    body.projectId = null;
  }
  return data;
}

/** Rileva il tipo di link dall'URL. */
function detectKind(url: string) {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
  if (/instagram\.com/i.test(url)) return 'instagram';
  return 'generico';
}

/** Sanitizza i campi consentiti del task evitando errori su proprietà estranee */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sanitizeTaskData(raw: any) {
  const clean: any = {};
  if (typeof raw.title === 'string' && raw.title.trim()) clean.title = raw.title.trim();
  if ('description' in raw) clean.description = raw.description ? String(raw.description).trim() : null;
  if ('priority' in raw && ['bassa', 'media', 'alta'].includes(raw.priority)) clean.priority = raw.priority;
  if ('status' in raw && ['da_fare', 'in_corso', 'completata'].includes(raw.status)) clean.status = raw.status;
  if ('list' in raw && ['oggi', 'backlog'].includes(raw.list)) clean.list = raw.list;
  if ('order' in raw) clean.order = Number(raw.order) || 0;
  if ('projectId' in raw) clean.projectId = raw.projectId ? String(raw.projectId) : null;
  if ('completedAt' in raw) {
    clean.completedAt = raw.completedAt && !isNaN(new Date(raw.completedAt).getTime()) ? new Date(raw.completedAt) : null;
  }
  if ('dueDate' in raw) {
    if (!raw.dueDate) {
      clean.dueDate = null;
    } else {
      const parsed = new Date(raw.dueDate);
      clean.dueDate = isNaN(parsed.getTime()) ? null : parsed;
    }
  }
  return clean;
}

// Crea task con tag e link (gestisce sia /api/tasks che /api/tasks/con-tag)
app.post(['/api/tasks', '/api/tasks/con-tag'], async (req, res) => {
  try {
    const raw = { ...req.body };
    const nested = await buildNestedData(raw);
    const clean = sanitizeTaskData(raw);
    if (!clean.title) return res.status(400).json({ message: 'Titolo obbligatorio' });

    const task = await prisma.task.create({
      data: { ...clean, ...nested },
      include: { links: true, tags: true, project: true },
    });
    res.status(201).json(task);
  } catch (e) {
    res.status(400).json({ message: 'Dati non validi', error: String(e) });
  }
});

// Aggiorna task con tag e link (gestisce sia /api/tasks/:id che /api/tasks/:id/con-tag)
app.put(['/api/tasks/:id', '/api/tasks/:id/con-tag'], async (req, res) => {
  try {
    const raw = { ...req.body };
    const nested = await buildNestedData(raw);
    const clean = sanitizeTaskData(raw);

    // Sostituzione completa di tag e link se passati
    if (nested.links) {
      await prisma.link.deleteMany({ where: { taskId: req.params.id } });
    }
    if (nested.tags) {
      await prisma.task.update({
        where: { id: req.params.id },
        data: { tags: { set: [] } },
      });
    }
    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: { ...clean, ...nested },
      include: { links: true, tags: true, project: true },
    });
    res.json(task);
  } catch (e) {
    res.status(400).json({ message: 'Aggiornamento non riuscito', error: String(e) });
  }
});

app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const raw = { ...req.body };
    const nested = await buildNestedData(raw);
    const clean = sanitizeTaskData(raw);

    const task = await prisma.task.update({
      where: { id: req.params.id },
      data: { ...clean, ...nested },
      include: { links: true, tags: true, project: true },
    });
    res.json(task);
  } catch (e) {
    res.status(400).json({ message: 'Aggiornamento non riuscito', error: String(e) });
  }
});

// Riordino dei task dopo drag & drop: array di id nell'ordine desiderato
app.put('/api/tasks/riordino', async (req, res) => {
  try {
    const ids = req.body.ids;
    if (!Array.isArray(ids)) return res.status(400).json({ message: 'ids mancante' });
    await prisma.$transaction(
      ids.map((id, index) => prisma.task.update({ where: { id }, data: { order: index } }))
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ message: 'Riordino non riuscito', error: String(e) });
  }
});

// NB: i router CRUD generici per media e readings vengono registrati più in
// basso (dopo i gestori POST/PUT personalizzati) affinché la creazione con
// `id` (aggiornamento) sia gestita dalla logica dedicata.
app.use('/api/tasks', crudRouter('task', { links: true, tags: true, project: true }));

// ---- Idee: creazione/aggiornamento con tag e link ----

app.post('/api/ideas', async (req, res) => {
  try {
    const { id, tagNames, links, ...data } = req.body;
    const tagIds = await resolveTagIds(tagNames ?? []);

    if (id) {
      if (Array.isArray(links)) {
        await prisma.link.deleteMany({ where: { ideaId: id } });
      }
      const idea = await prisma.idea.update({
        where: { id },
        data: {
          title: data.title,
          content: data.content ?? null,
          category: data.category ?? null,
          status: data.status ?? 'bozza',
          tags: { set: tagIds.map((tid: string) => ({ id: tid })) },
          ...(Array.isArray(links)
            ? {
                links: {
                  create: links.map((l: any) => ({
                    url: l.url,
                    label: l.label ?? null,
                    kind: detectKind(l.url),
                  })),
                },
              }
            : {}),
        },
        include: { tags: true, links: true },
      });
      return res.json(idea);
    } else {
      const idea = await prisma.idea.create({
        data: {
          title: data.title,
          content: data.content ?? null,
          category: data.category ?? null,
          status: data.status ?? 'bozza',
          tags: {
            connect: tagIds.map((tid: string) => ({ id: tid })),
          },
          links: {
            create: (links ?? []).map((l: any) => ({
              url: l.url,
              label: l.label ?? null,
              kind: detectKind(l.url),
            })),
          },
        },
        include: { tags: true, links: true },
      });
      return res.status(201).json(idea);
    }
  } catch (e) {
    res.status(400).json({ message: e instanceof Error ? e.message : 'Dati non validi' });
  }
});

app.use('/api/ideas', crudRouter('idea', { links: true, tags: true }));

// ---- Reminder: creazione/aggiornamento con data e ricorrenza ----

const RICORRENZE = ['mai', 'giornaliera', 'settimanale', 'mensile'];

// Reminder in scadenza nei prossimi 7 giorni (per badge/dashboard)
app.get('/api/reminders/prossimi', async (_req, res) => {
  try {
    const limite = new Date();
    limite.setDate(limite.getDate() + 7);
    const reminders = await prisma.reminder.findMany({
      where: { deletedAt: null, status: 'attivo', dueAt: { lte: limite } },
      orderBy: { dueAt: 'asc' },
    });
    res.json(reminders);
  } catch (e) {
    res.status(500).json({ message: 'Errore caricamento promemoria', error: String(e) });
  }
});

app.post('/api/reminders', async (req, res) => {
  try {
    const { id, ...data } = req.body;
    if (data.recurrence && !RICORRENZE.includes(data.recurrence)) {
      return res.status(400).json({ message: 'Ricorrenza non valida' });
    }
    if (!data.dueAt) {
      return res.status(400).json({ message: 'Data e ora obbligatorie' });
    }
    const parsedDueAt = new Date(data.dueAt);
    if (isNaN(parsedDueAt.getTime())) {
      return res.status(400).json({ message: 'Data o ora non valida' });
    }
    const payload = {
      title: data.title,
      description: data.description ?? null,
      dueAt: parsedDueAt,
      recurrence: data.recurrence ?? 'mai',
      status: data.status ?? 'attivo',
      completedAt:
        data.status === 'completato'
          ? data.completedAt && !isNaN(new Date(data.completedAt).getTime())
            ? new Date(data.completedAt)
            : new Date()
          : null,
    };
    const reminder = id
      ? await prisma.reminder.update({ where: { id }, data: payload })
      : await prisma.reminder.create({ data: payload });
    res.status(id ? 200 : 201).json(reminder);
  } catch (e) {
    res.status(400).json({ message: e instanceof Error ? e.message : 'Dati non validi' });
  }
});

app.use('/api/reminders', crudRouter('reminder', {}));

// ---- Progetti: creazione/aggiornamento con link e task inclusi ----

app.post('/api/projects', async (req, res) => {
  try {
    const { id, links, ...data } = req.body;
    const projectInclude = {
      links: true,
      tasks: { where: { deletedAt: null }, orderBy: { order: 'asc' as const } },
    };

    const parsedDueDate =
      data.dueDate && !isNaN(new Date(data.dueDate).getTime()) ? new Date(data.dueDate) : null;

    if (id) {
      if (Array.isArray(links)) {
        await prisma.link.deleteMany({ where: { projectId: id } });
      }
      const project = await prisma.project.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description ?? null,
          status: data.status ?? 'idea',
          dueDate: parsedDueDate,
          notes: data.notes ?? null,
          ...(Array.isArray(links)
            ? {
                links: {
                  create: links.map((l: any) => ({
                    url: l.url,
                    label: l.label ?? null,
                    kind: detectKind(l.url),
                  })),
                },
              }
            : {}),
        },
        include: projectInclude,
      });
      return res.json(project);
    } else {
      const project = await prisma.project.create({
        data: {
          name: data.name,
          description: data.description ?? null,
          status: data.status ?? 'idea',
          dueDate: parsedDueDate,
          notes: data.notes ?? null,
          links: {
            create: (links ?? []).map((l: any) => ({
              url: l.url,
              label: l.label ?? null,
              kind: detectKind(l.url),
            })),
          },
        },
        include: projectInclude,
      });
      return res.status(201).json(project);
    }
  } catch (e) {
    res.status(400).json({ message: e instanceof Error ? e.message : 'Dati non validi' });
  }
});

app.use(
  '/api/projects',
  crudRouter('project', {
    links: true,
    tasks: { where: { deletedAt: null }, orderBy: { order: 'asc' as const } },
  })
);

// Lista cestino: elementi eliminati di tutte le entità
app.get('/api/cestino', async (_req, res) => {
  try {
    const [tasks, media, readings, ideas, reminders, projects, workoutPlans] = await Promise.all([
      prisma.task.findMany({ where: { deletedAt: { not: null } }, include: { links: true, tags: true } }),
      prisma.media.findMany({ where: { deletedAt: { not: null } }, include: { links: true } }),
      prisma.reading.findMany({ where: { deletedAt: { not: null } }, include: { links: true } }),
      prisma.idea.findMany({ where: { deletedAt: { not: null } }, include: { links: true, tags: true } }),
      prisma.reminder.findMany({ where: { deletedAt: { not: null } } }),
      prisma.project.findMany({ where: { deletedAt: { not: null } }, include: { links: true } }),
      prisma.workoutPlan.findMany({ where: { deletedAt: { not: null } }, include: { exercises: true } }),
    ]);
    res.json([
      ...tasks.map((t: any) => ({ ...t, entity: 'task' })),
      ...media.map((m: any) => ({ ...m, entity: 'media' })),
      ...readings.map((r: any) => ({ ...r, entity: 'reading' })),
      ...ideas.map((i: any) => ({ ...i, entity: 'idea' })),
      ...reminders.map((r: any) => ({ ...r, entity: 'reminder' })),
      ...projects.map((p: any) => ({ ...p, entity: 'project' })),
      ...workoutPlans.map((w: any) => ({ ...w, entity: 'workoutPlan', title: w.name })),
    ]);
  } catch (e) {
    res.status(500).json({ message: 'Errore caricamento cestino', error: String(e) });
  }
});

// Eliminazione definitiva di un singolo elemento dal cestino
app.delete('/api/cestino/:entity/:id', async (req, res) => {
  const { entity, id } = req.params;
  try {
    switch (entity) {
      case 'task':
        await prisma.link.deleteMany({ where: { taskId: id } });
        await prisma.task.delete({ where: { id } });
        break;
      case 'media':
        await prisma.link.deleteMany({ where: { mediaId: id } });
        await prisma.media.delete({ where: { id } });
        break;
      case 'reading':
        await prisma.link.deleteMany({ where: { readingId: id } });
        await prisma.reading.delete({ where: { id } });
        break;
      case 'idea':
        await prisma.link.deleteMany({ where: { ideaId: id } });
        await prisma.idea.delete({ where: { id } });
        break;
      case 'reminder':
        await prisma.reminder.delete({ where: { id } });
        break;
      case 'project':
        await prisma.link.deleteMany({ where: { projectId: id } });
        // Scollega i task dal progetto prima di eliminarlo
        await prisma.task.updateMany({ where: { projectId: id }, data: { projectId: null } });
        await prisma.project.delete({ where: { id } });
        break;
      case 'workoutPlan':
        await prisma.workoutExercise.deleteMany({ where: { planId: id } });
        await prisma.workoutSession.updateMany({ where: { planId: id }, data: { planId: null } });
        await prisma.workoutPlan.delete({ where: { id } });
        break;
      default:
        return res.status(400).json({ message: 'Entità non supportata per eliminazione definitiva' });
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ message: 'Eliminazione definitiva fallita', error: String(e) });
  }
});

// Svuota completamente il cestino (eliminazione permanente di tutti gli elementi cestinati)
app.post('/api/cestino/svuota', async (_req, res) => {
  try {
    const deletedTasks = await prisma.task.findMany({ where: { deletedAt: { not: null } }, select: { id: true } });
    const taskIds = deletedTasks.map((t) => t.id);
    const deletedMedia = await prisma.media.findMany({ where: { deletedAt: { not: null } }, select: { id: true } });
    const mediaIds = deletedMedia.map((m) => m.id);
    const deletedReadings = await prisma.reading.findMany({ where: { deletedAt: { not: null } }, select: { id: true } });
    const readingIds = deletedReadings.map((r) => r.id);
    const deletedIdeas = await prisma.idea.findMany({ where: { deletedAt: { not: null } }, select: { id: true } });
    const ideaIds = deletedIdeas.map((i) => i.id);
    const deletedProjects = await prisma.project.findMany({ where: { deletedAt: { not: null } }, select: { id: true } });
    const projectIds = deletedProjects.map((p) => p.id);
    const deletedPlans = await prisma.workoutPlan.findMany({ where: { deletedAt: { not: null } }, select: { id: true } });
    const planIds = deletedPlans.map((p) => p.id);

    await prisma.$transaction([
      prisma.link.deleteMany({
        where: {
          OR: [
            { taskId: { in: taskIds } },
            { mediaId: { in: mediaIds } },
            { readingId: { in: readingIds } },
            { ideaId: { in: ideaIds } },
            { projectId: { in: projectIds } },
          ],
        },
      }),
      prisma.task.updateMany({ where: { projectId: { in: projectIds } }, data: { projectId: null } }),
      prisma.task.deleteMany({ where: { id: { in: taskIds } } }),
      prisma.media.deleteMany({ where: { id: { in: mediaIds } } }),
      prisma.reading.deleteMany({ where: { id: { in: readingIds } } }),
      prisma.idea.deleteMany({ where: { id: { in: ideaIds } } }),
      prisma.reminder.deleteMany({ where: { deletedAt: { not: null } } }),
      prisma.workoutSession.updateMany({ where: { planId: { in: planIds } }, data: { planId: null } }),
      prisma.workoutExercise.deleteMany({ where: { planId: { in: planIds } } }),
      prisma.workoutPlan.deleteMany({ where: { id: { in: planIds } } }),
      prisma.project.deleteMany({ where: { id: { in: projectIds } } }),
    ]);

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: 'Errore nello svuotamento del cestino', error: String(e) });
  }
});

// ---- Palestra: schede, esercizi, registro, statistiche ----

/** Schede con esercizi inclusi. */
app.get('/api/workout-plans', async (_req, res) => {
  try {
    const plans = await prisma.workoutPlan.findMany({
      where: { deletedAt: null },
      include: { exercises: { orderBy: { order: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(plans);
  } catch (e) {
    res.status(500).json({ message: 'Errore caricamento schede', error: String(e) });
  }
});

/** Crea o aggiorna una scheda con i suoi esercizi (sostituzione completa). */
app.post('/api/workout-plans', async (req, res) => {
  try {
    const { id, exercises, ...planData } = req.body;
    const exerciseData = (exercises ?? []).map((e: any, i: number) => ({
      name: e.name,
      muscleGroup: e.muscleGroup,
      sets: Number(e.sets) || 3,
      reps: e.reps ?? '',
      weight: e.weight === '' || e.weight == null ? null : Math.max(0, Number(e.weight)),
      restSeconds: e.restSeconds ? Math.max(0, Number(e.restSeconds)) : null,
      notes: e.notes ?? null,
      youtubeUrl: e.youtubeUrl ?? null,
      imageUrl: e.imageUrl ?? null,
      durationSeconds: e.durationSeconds ? Number(e.durationSeconds) : null,
      order: i,
    }));
    const plan = id
      ? await prisma.workoutPlan.update({
          where: { id },
          data: {
            name: planData.name,
            notes: planData.notes ?? null,
            exercises: { deleteMany: {}, create: exerciseData },
          },
          include: { exercises: true },
        })
      : await prisma.workoutPlan.create({
          data: {
            name: planData.name,
            notes: planData.notes ?? null,
            exercises: { create: exerciseData },
          },
          include: { exercises: true },
        });
    res.status(id ? 200 : 201).json(plan);
  } catch (e) {
    res.status(400).json({ message: 'Dati scheda non validi', error: String(e) });
  }
});

/** Duplica una scheda con tutti gli esercizi. */
app.post('/api/workout-plans/:id/duplica', async (req, res) => {
  try {
    const orig = await prisma.workoutPlan.findUnique({
      where: { id: req.params.id },
      include: { exercises: { orderBy: { order: 'asc' } } },
    });
    if (!orig) return res.status(404).json({ message: 'Scheda non trovata' });
    const copy = await prisma.workoutPlan.create({
      data: {
        name: `${orig.name} (copia)`,
        notes: orig.notes,
        exercises: {
          create: orig.exercises.map((e) => ({
            name: e.name,
            muscleGroup: e.muscleGroup,
            sets: e.sets,
            reps: e.reps,
            weight: e.weight,
            restSeconds: e.restSeconds,
            notes: e.notes,
            youtubeUrl: e.youtubeUrl,
            imageUrl: e.imageUrl,
            durationSeconds: e.durationSeconds,
            order: e.order,
          })),
        },
      },
      include: { exercises: true },
    });
    res.status(201).json(copy);
  } catch (e) {
    res.status(400).json({ message: 'Duplicazione non riuscita', error: String(e) });
  }
});

/** Registro allenamenti: lista sessioni recenti. */
app.get('/api/workout-sessions', async (_req, res) => {
  try {
    const sessions = await prisma.workoutSession.findMany({
      include: { plan: { select: { name: true } } },
      orderBy: { date: 'desc' },
      take: 100,
    });
    res.json(sessions);
  } catch (e) {
    res.status(500).json({ message: 'Errore caricamento sessioni', error: String(e) });
  }
});

/** Statistiche: allenamenti completati nella settimana e nel mese correnti. */
app.get('/api/workout-stats', async (_req, res) => {
  try {
    const now = new Date();
    const inizioSettimana = new Date(now);
    inizioSettimana.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // lunedì
    inizioSettimana.setHours(0, 0, 0, 0);
    const inizioMese = new Date(now.getFullYear(), now.getMonth(), 1);

    const [settimana, mese] = await Promise.all([
      prisma.workoutSession.count({ where: { date: { gte: inizioSettimana } } }),
      prisma.workoutSession.count({ where: { date: { gte: inizioMese } } }),
    ]);
    res.json({ settimana, mese });
  } catch (e) {
    res.status(500).json({ message: 'Errore calcolo statistiche', error: String(e) });
  }
});

/** Elimina direttamente una sessione registrata. */
app.delete('/api/workout-sessions/:id', async (req, res) => {
  try {
    await prisma.workoutSession.delete({
      where: { id: req.params.id },
    });
    res.json({ ok: true, id: req.params.id });
  } catch (e) {
    res.status(400).json({ message: 'Eliminazione sessione non riuscita', error: String(e) });
  }
});

app.use('/api/workout-plans', crudRouter('workoutPlan', {}));

// Registro allenamenti: la sessione memorizza i dettagli in completedJson.
// Il middleware trasforma `completed` in JSON prima del router CRUD.
app.use('/api/workout-sessions', (req, _res, next) => {
  if (req.method === 'POST' && req.body?.completed) {
    const { completed, ...rest } = req.body;
    req.body = { ...rest, completedJson: JSON.stringify(completed) };
  }
  next();
});
app.use('/api/workout-sessions', crudRouter('workoutSession', {}));

// ---- Media & Letture ----

const TIPI_MEDIA = ['film', 'serie', 'anime'];
const STATI_MEDIA = ['da_vedere', 'in_corso', 'completato'];
const TIPI_LETTURA = ['libro', 'manga'];
const STATI_LETTURA = ['da_leggere', 'in_corso', 'completato'];

/** Valida e normalizza il rating (1-10, mezzi punti). */
function validaRating(rating: unknown): number | null {
  if (rating === '' || rating == null) return null;
  const n = Number(rating);
  if (Number.isNaN(n) || n < 1 || n > 10) {
    throw new Error('Il rating deve essere tra 1 e 10');
  }
  return Math.round(n * 2) / 2; // mezzi punti
}

/** Crea o aggiorna un Media con validazione rating e stato. */
app.post('/api/media', async (req, res) => {
  try {
    const { id, ...data } = req.body;
    if (data.type && !TIPI_MEDIA.includes(data.type)) {
      return res.status(400).json({ message: 'Tipo media non valido' });
    }
    if (data.status && !STATI_MEDIA.includes(data.status)) {
      return res.status(400).json({ message: 'Stato media non valido' });
    }
    const payload = {
      title: data.title,
      type: data.type ?? 'film',
      status: data.status ?? 'da_vedere',
      rating: validaRating(data.rating),
      platform: data.platform ?? null,
      notes: data.notes ?? null,
      coverUrl: data.coverUrl ?? null,
      completedAt:
        data.status === 'completato'
          ? data.completedAt
            ? new Date(data.completedAt)
            : new Date()
          : null,
    };
    const media = id
      ? await prisma.media.update({ where: { id }, data: payload })
      : await prisma.media.create({ data: payload });
    res.status(id ? 200 : 201).json(media);
  } catch (e) {
    res.status(400).json({ message: e instanceof Error ? e.message : 'Dati non validi' });
  }
});

/** Crea o aggiorna una Lettura con validazione rating, pagine e stato. */
app.post('/api/readings', async (req, res) => {
  try {
    const { id, ...data } = req.body;
    if (data.type && !TIPI_LETTURA.includes(data.type)) {
      return res.status(400).json({ message: 'Tipo lettura non valido' });
    }
    if (data.status && !STATI_LETTURA.includes(data.status)) {
      return res.status(400).json({ message: 'Stato lettura non valido' });
    }
    const totalPages = data.totalPages ? Math.max(0, Number(data.totalPages)) : null;
    const currentPage = data.currentPage ? Math.max(0, Number(data.currentPage)) : null;
    if (totalPages != null && currentPage != null && currentPage > totalPages) {
      return res.status(400).json({ message: 'La pagina corrente supera il totale delle pagine' });
    }
    const payload = {
      title: data.title,
      author: data.author ?? null,
      type: data.type ?? 'libro',
      status: data.status ?? 'da_leggere',
      totalPages,
      currentPage,
      rating: validaRating(data.rating),
      notes: data.notes ?? null,
      coverUrl: data.coverUrl ?? null,
      completedAt:
        data.status === 'completato'
          ? data.completedAt
            ? new Date(data.completedAt)
            : new Date()
          : null,
    };
    const reading = id
      ? await prisma.reading.update({ where: { id }, data: payload })
      : await prisma.reading.create({ data: payload });
    res.status(id ? 200 : 201).json(reading);
  } catch (e) {
    res.status(400).json({ message: e instanceof Error ? e.message : 'Dati non validi' });
  }
});

app.use('/api/media', crudRouter('media'));
app.use('/api/readings', crudRouter('reading'));

// ---- Ricerca Globale ----
app.get('/api/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q || q.length < 2) {
    return res.json([]);
  }

  try {
    const [tasks, projects, ideas, media, readings, reminders, plans] = await Promise.all([
      prisma.task.findMany({
        where: {
          deletedAt: null,
          OR: [{ title: { contains: q } }, { description: { contains: q } }],
        },
        take: 10,
      }),
      prisma.project.findMany({
        where: {
          deletedAt: null,
          OR: [{ name: { contains: q } }, { description: { contains: q } }, { notes: { contains: q } }],
        },
        take: 10,
      }),
      prisma.idea.findMany({
        where: {
          deletedAt: null,
          OR: [{ title: { contains: q } }, { content: { contains: q } }],
        },
        take: 10,
      }),
      prisma.media.findMany({
        where: {
          deletedAt: null,
          OR: [{ title: { contains: q } }, { notes: { contains: q } }],
        },
        take: 10,
      }),
      prisma.reading.findMany({
        where: {
          deletedAt: null,
          OR: [{ title: { contains: q } }, { author: { contains: q } }, { notes: { contains: q } }],
        },
        take: 10,
      }),
      prisma.reminder.findMany({
        where: {
          deletedAt: null,
          OR: [{ title: { contains: q } }, { description: { contains: q } }],
        },
        take: 10,
      }),
      prisma.workoutPlan.findMany({
        where: {
          deletedAt: null,
          OR: [{ name: { contains: q } }, { notes: { contains: q } }],
        },
        take: 10,
      }),
    ]);

    const results = [
      ...tasks.map((t) => ({
        id: t.id,
        type: 'task',
        title: t.title,
        subtitle: t.list === 'oggi' ? 'To-do (Oggi)' : 'To-do (Backlog)',
        path: '/todo',
      })),
      ...projects.map((p) => ({
        id: p.id,
        type: 'project',
        title: p.name,
        subtitle: `Progetto · ${p.status}`,
        path: '/progetti',
      })),
      ...ideas.map((i) => ({
        id: i.id,
        type: 'idea',
        title: i.title,
        subtitle: i.category ? `Idea · ${i.category}` : 'Idea',
        path: '/idee',
      })),
      ...media.map((m) => ({
        id: m.id,
        type: 'media',
        title: m.title,
        subtitle: `Media · ${m.type} (${m.status})`,
        path: '/media',
      })),
      ...readings.map((r) => ({
        id: r.id,
        type: 'reading',
        title: r.title,
        subtitle: `${r.type === 'libro' ? 'Libro' : 'Manga'}${r.author ? ` · ${r.author}` : ''}`,
        path: '/letture',
      })),
      ...reminders.map((rem) => ({
        id: rem.id,
        type: 'reminder',
        title: rem.title,
        subtitle: `Reminder · ${new Date(rem.dueAt).toLocaleDateString('it-IT')}`,
        path: '/reminder',
      })),
      ...plans.map((pl) => ({
        id: pl.id,
        type: 'gym',
        title: pl.name,
        subtitle: 'Scheda palestra',
        path: '/palestra',
      })),
    ];

    res.json(results);
  } catch (e) {
    res.status(500).json({ message: 'Errore durante la ricerca', error: String(e) });
  }
});

// ---- Backup & Export / Import ----
app.get('/api/backup/export', async (_req, res) => {
  try {
    const [
      tasks,
      tags,
      links,
      workoutPlans,
      workoutExercises,
      workoutSessions,
      media,
      readings,
      ideas,
      reminders,
      projects,
    ] = await Promise.all([
      prisma.task.findMany({ include: { tags: true } }),
      prisma.tag.findMany(),
      prisma.link.findMany(),
      prisma.workoutPlan.findMany(),
      prisma.workoutExercise.findMany(),
      prisma.workoutSession.findMany(),
      prisma.media.findMany(),
      prisma.reading.findMany(),
      prisma.idea.findMany({ include: { tags: true } }),
      prisma.reminder.findMany(),
      prisma.project.findMany(),
    ]);

    const backup = {
      app: 'MyLife Hub',
      version: '1.0',
      exportedAt: new Date().toISOString(),
      counts: {
        tasks: tasks.length,
        projects: projects.length,
        ideas: ideas.length,
        media: media.length,
        readings: readings.length,
        reminders: reminders.length,
        workoutPlans: workoutPlans.length,
        workoutSessions: workoutSessions.length,
      },
      data: {
        tags,
        workoutPlans,
        workoutExercises,
        workoutSessions,
        projects,
        tasks: tasks.map(({ tags, ...rest }) => ({
          ...rest,
          tagIds: tags.map((t) => t.id),
        })),
        ideas: ideas.map(({ tags, ...rest }) => ({
          ...rest,
          tagIds: tags.map((t) => t.id),
        })),
        media,
        readings,
        reminders,
        links,
      },
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="mylife-hub-backup-${new Date().toISOString().slice(0, 10)}.json"`
    );
    res.json(backup);
  } catch (e) {
    res.status(500).json({ message: 'Errore durante l\'esportazione del backup', error: String(e) });
  }
});

app.post('/api/backup/import', async (req, res) => {
  const payload = req.body;
  if (!payload || !payload.data) {
    return res.status(400).json({ message: 'File di backup non valido o privo di dati' });
  }

  const { data } = payload;

  try {
    // Eseguiamo il restore completo in modo atomico
    await prisma.$transaction(async (tx) => {
      // 1. Pulizia tabelle esistenti in ordine di dipendenza
      await tx.link.deleteMany();
      await tx.workoutExercise.deleteMany();
      await tx.workoutSession.deleteMany();
      await tx.task.deleteMany();
      await tx.project.deleteMany();
      await tx.idea.deleteMany();
      await tx.reading.deleteMany();
      await tx.media.deleteMany();
      await tx.reminder.deleteMany();
      await tx.workoutPlan.deleteMany();
      await tx.tag.deleteMany();

      // 2. Ripristino dei dati
      if (Array.isArray(data.tags) && data.tags.length > 0) {
        await tx.tag.createMany({ data: data.tags });
      }

      if (Array.isArray(data.workoutPlans) && data.workoutPlans.length > 0) {
        await tx.workoutPlan.createMany({
          data: data.workoutPlans.map((w: any) => ({
            id: w.id,
            name: w.name,
            notes: w.notes ?? null,
            createdAt: w.createdAt ? new Date(w.createdAt) : new Date(),
            deletedAt: w.deletedAt ? new Date(w.deletedAt) : null,
          })),
        });
      }

      if (Array.isArray(data.workoutExercises) && data.workoutExercises.length > 0) {
        await tx.workoutExercise.createMany({
          data: data.workoutExercises.map((e: any) => ({
            id: e.id,
            planId: e.planId,
            name: e.name,
            muscleGroup: e.muscleGroup,
            sets: e.sets,
            reps: e.reps,
            weight: e.weight ?? null,
            restSeconds: e.restSeconds ?? null,
            notes: e.notes ?? null,
            youtubeUrl: e.youtubeUrl ?? null,
            imageUrl: e.imageUrl ?? null,
            durationSeconds: e.durationSeconds ?? null,
            order: e.order ?? 0,
          })),
        });
      }

      if (Array.isArray(data.workoutSessions) && data.workoutSessions.length > 0) {
        await tx.workoutSession.createMany({
          data: data.workoutSessions.map((s: any) => ({
            id: s.id,
            planId: s.planId ?? null,
            date: new Date(s.date),
            notes: s.notes ?? null,
            completedJson: s.completedJson ?? null,
            createdAt: s.createdAt ? new Date(s.createdAt) : new Date(),
          })),
        });
      }

      if (Array.isArray(data.projects) && data.projects.length > 0) {
        await tx.project.createMany({
          data: data.projects.map((p: any) => ({
            id: p.id,
            name: p.name,
            description: p.description ?? null,
            status: p.status ?? 'idea',
            dueDate: p.dueDate ? new Date(p.dueDate) : null,
            notes: p.notes ?? null,
            deletedAt: p.deletedAt ? new Date(p.deletedAt) : null,
            createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
          })),
        });
      }

      if (Array.isArray(data.tasks) && data.tasks.length > 0) {
        for (const t of data.tasks) {
          const { tagIds, ...taskData } = t;
          await tx.task.create({
            data: {
              id: taskData.id,
              title: taskData.title,
              description: taskData.description ?? null,
              priority: taskData.priority ?? 'media',
              status: taskData.status ?? 'da_fare',
              list: taskData.list ?? 'oggi',
              dueDate: taskData.dueDate ? new Date(taskData.dueDate) : null,
              completedAt: taskData.completedAt ? new Date(taskData.completedAt) : null,
              order: taskData.order ?? 0,
              projectId: taskData.projectId ?? null,
              deletedAt: taskData.deletedAt ? new Date(taskData.deletedAt) : null,
              createdAt: taskData.createdAt ? new Date(taskData.createdAt) : new Date(),
              updatedAt: taskData.updatedAt ? new Date(taskData.updatedAt) : new Date(),
              tags: Array.isArray(tagIds) && tagIds.length > 0
                ? { connect: tagIds.map((id: string) => ({ id })) }
                : undefined,
            },
          });
        }
      }

      if (Array.isArray(data.ideas) && data.ideas.length > 0) {
        for (const i of data.ideas) {
          const { tagIds, ...ideaData } = i;
          await tx.idea.create({
            data: {
              id: ideaData.id,
              title: ideaData.title,
              content: ideaData.content ?? null,
              category: ideaData.category ?? null,
              status: ideaData.status ?? 'bozza',
              deletedAt: ideaData.deletedAt ? new Date(ideaData.deletedAt) : null,
              createdAt: ideaData.createdAt ? new Date(ideaData.createdAt) : new Date(),
              tags: Array.isArray(tagIds) && tagIds.length > 0
                ? { connect: tagIds.map((id: string) => ({ id })) }
                : undefined,
            },
          });
        }
      }

      if (Array.isArray(data.media) && data.media.length > 0) {
        await tx.media.createMany({
          data: data.media.map((m: any) => ({
            id: m.id,
            title: m.title,
            type: m.type,
            status: m.status ?? 'da_vedere',
            rating: m.rating ?? null,
            platform: m.platform ?? null,
            notes: m.notes ?? null,
            coverUrl: m.coverUrl ?? null,
            completedAt: m.completedAt ? new Date(m.completedAt) : null,
            deletedAt: m.deletedAt ? new Date(m.deletedAt) : null,
            createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
          })),
        });
      }

      if (Array.isArray(data.readings) && data.readings.length > 0) {
        await tx.reading.createMany({
          data: data.readings.map((r: any) => ({
            id: r.id,
            title: r.title,
            author: r.author ?? null,
            type: r.type,
            status: r.status ?? 'da_leggere',
            totalPages: r.totalPages ?? null,
            currentPage: r.currentPage ?? null,
            rating: r.rating ?? null,
            notes: r.notes ?? null,
            coverUrl: r.coverUrl ?? null,
            completedAt: r.completedAt ? new Date(r.completedAt) : null,
            deletedAt: r.deletedAt ? new Date(r.deletedAt) : null,
            createdAt: r.createdAt ? new Date(r.createdAt) : new Date(),
          })),
        });
      }

      if (Array.isArray(data.reminders) && data.reminders.length > 0) {
        await tx.reminder.createMany({
          data: data.reminders.map((rem: any) => ({
            id: rem.id,
            title: rem.title,
            description: rem.description ?? null,
            dueAt: new Date(rem.dueAt),
            recurrence: rem.recurrence ?? 'mai',
            status: rem.status ?? 'attivo',
            completedAt: rem.completedAt ? new Date(rem.completedAt) : null,
            deletedAt: rem.deletedAt ? new Date(rem.deletedAt) : null,
            createdAt: rem.createdAt ? new Date(rem.createdAt) : new Date(),
          })),
        });
      }

      if (Array.isArray(data.links) && data.links.length > 0) {
        await tx.link.createMany({
          data: data.links.map((l: any) => ({
            id: l.id,
            url: l.url,
            label: l.label ?? null,
            kind: l.kind ?? 'generico',
            taskId: l.taskId ?? null,
            ideaId: l.ideaId ?? null,
            mediaId: l.mediaId ?? null,
            readingId: l.readingId ?? null,
            projectId: l.projectId ?? null,
          })),
        });
      }
    });

    res.json({ ok: true, message: 'Ripristino completato con successo' });
  } catch (e) {
    res.status(500).json({ message: 'Errore durante il ripristino del backup', error: String(e) });
  }
});

// ---- Info rete locale per accesso rapido da smartphone ----
app.get('/api/network-info', (_req, res) => {
  const interfaces = os.networkInterfaces();
  const candidates: { name: string; address: string; score: number }[] = [];

  for (const [name, iface] of Object.entries(interfaces)) {
    if (!iface) continue;
    for (const alias of iface) {
      if (alias.family === 'IPv4' && !alias.internal) {
        const lowerName = name.toLowerCase();
        const isVirtual =
          lowerName.includes('vethernet') ||
          lowerName.includes('wsl') ||
          lowerName.includes('hyper-v') ||
          lowerName.includes('virtualbox') ||
          lowerName.includes('vmware') ||
          alias.address.startsWith('192.168.56.');

        let score = 0;
        if (!isVirtual) score += 100;
        if (lowerName.includes('wi-fi') || lowerName.includes('wifi') || lowerName.includes('wlan')) {
          score += 50;
        }
        if (alias.address.startsWith('192.168.1.') || alias.address.startsWith('192.168.0.')) {
          score += 20;
        }
        candidates.push({ name, address: alias.address, score });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const addresses = candidates.map((c) => c.address);
  res.json({
    preferredAddress: addresses[0] || null,
    addresses,
    clientPort: 5173,
  });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ message: 'Errore interno del server' });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server MyLife Hub attivo su http://localhost:${PORT}`);
});
