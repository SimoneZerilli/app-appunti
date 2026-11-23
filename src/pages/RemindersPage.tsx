import { useEffect, useState } from 'react';
import { useDataStore } from '@/store/dataStore';
import { Button } from '@/components/ui/Button';
import { Input, Textarea, Label } from '@/components/ui/Fields';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  showReminderNotification,
} from '@/lib/notifications';
import type { ReminderItem } from '@/lib/types';

const RICORRENZE = ['mai', 'giornaliera', 'settimanale', 'mensile'] as const;

const ETICHETTA_RICORRENZA: Record<string, string> = {
  mai: 'Nessuna (una volta)',
  giornaliera: 'Ogni giorno',
  settimanale: 'Ogni settimana',
  mensile: 'Ogni mese',
};

function calcolaProssimaRicorrenza(dataIso: string, ricorrenza: string): string {
  const d = new Date(dataIso);
  const now = new Date();
  while (d <= now) {
    if (ricorrenza === 'giornaliera') d.setDate(d.getDate() + 1);
    else if (ricorrenza === 'settimanale') d.setDate(d.getDate() + 7);
    else if (ricorrenza === 'mensile') d.setMonth(d.getMonth() + 1);
    else break;
  }
  return d.toISOString();
}

/** Pagina Reminder: promemoria con data, ora, ricorrenza e notifiche locali. */
export function RemindersPage() {
  const { reminders, fetchReminders, saveReminder, deleteReminder } = useDataStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderItem | null>(null);
  const [titolo, setTitolo] = useState('');
  const [descrizione, setDescrizione] = useState('');
  const [data, setData] = useState('');
  const [ora, setOra] = useState('');
  const [ricorrenza, setRicorrenza] = useState<string>('mai');
  const [filtro, setFiltro] = useState<'tutti' | 'attivi' | 'scaduti' | 'completati'>('attivi');

  // Notifiche browser
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    fetchReminders().catch(() => {});
    setNotifPermission(getNotificationPermission());
  }, [fetchReminders]);

  // Controlla promemoria in scadenza per notifiche push locali
  useEffect(() => {
    if (notifPermission !== 'granted') return;
    const interval = setInterval(() => {
      const now = Date.now();
      reminders.forEach((r) => {
        if (r.status === 'attivo') {
          const time = new Date(r.dueAt).getTime();
          // Notifica se è entro l'ultimo minuto e non ancora notificato
          if (time <= now && now - time < 60000) {
            showReminderNotification(`⏰ Promemoria: ${r.title}`, {
              body: r.description ?? 'È il momento per questa attività!',
              tag: `reminder-${r.id}`,
            });
          }
        }
      });
    }, 30000);

    return () => clearInterval(interval);
  }, [reminders, notifPermission]);

  const attivaNotifiche = async () => {
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
  };

  const apriModale = (r?: ReminderItem) => {
    setEditing(r ?? null);
    setTitolo(r?.title ?? '');
    setDescrizione(r?.description ?? '');
    const d = r?.dueAt ? new Date(r.dueAt) : null;
    setData(d ? d.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10));
    setOra(d ? d.toTimeString().slice(0, 5) : '09:00');
    setRicorrenza(r?.recurrence ?? 'mai');
    setModalOpen(true);
  };

  const salva = async () => {
    if (!titolo.trim() || !data) return;
    await saveReminder({
      id: editing?.id,
      title: titolo.trim(),
      description: descrizione.trim() || null,
      dueAt: new Date(`${data}T${ora || '09:00'}`).toISOString(),
      recurrence: ricorrenza,
      status: 'attivo',
    });
    setModalOpen(false);
  };

  /** Toggle stato reminder (completato / attivo con avanzamento ricorrenza). */
  const toggleStato = async (r: ReminderItem) => {
    if (r.status === 'completato') {
      // Riattiva
      await saveReminder({
        id: r.id,
        title: r.title,
        description: r.description ?? null,
        dueAt: r.dueAt,
        recurrence: r.recurrence,
        status: 'attivo',
      });
    } else {
      // Se è ricorrente, calcoliamo la prossima data e rimane attivo
      if (r.recurrence !== 'mai') {
        const nextDue = calcolaProssimaRicorrenza(r.dueAt, r.recurrence);
        await saveReminder({
          id: r.id,
          title: r.title,
          description: r.description ?? null,
          dueAt: nextDue,
          recurrence: r.recurrence,
          status: 'attivo',
        });
      } else {
        await saveReminder({
          id: r.id,
          title: r.title,
          description: r.description ?? null,
          dueAt: r.dueAt,
          recurrence: r.recurrence,
          status: 'completato',
        });
      }
    }
  };

  const formattaData = (iso: string) =>
    new Date(iso).toLocaleString('it-IT', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  /** Calcola lo stato temporale e l'urgenza di un reminder. */
  const urgenza = (r: ReminderItem) => {
    if (r.status === 'completato') {
      return { testo: 'Completato', classe: 'text-zinc-500 bg-zinc-800' };
    }
    const diff = new Date(r.dueAt).getTime() - Date.now();
    const giorni = diff / 86400000;
    if (diff < 0) {
      return { testo: 'Scaduto', classe: 'text-red-400 border-red-500/30 bg-red-950/40' };
    }
    if (giorni < 1) {
      return { testo: 'Oggi!', classe: 'text-amber-400 border-amber-500/30 bg-amber-950/40' };
    }
    if (giorni < 2) {
      return { testo: 'Domani', classe: 'text-blue-400 border-blue-500/30 bg-blue-950/40' };
    }
    if (giorni < 7) {
      return {
        testo: `Tra ${Math.ceil(giorni)} gg`,
        classe: 'text-zinc-300 border-zinc-700 bg-zinc-800',
      };
    }
    return { testo: 'Futuro', classe: 'text-zinc-400 border-zinc-800 bg-zinc-900' };
  };

  const isScaduto = (r: ReminderItem) =>
    r.status === 'attivo' && new Date(r.dueAt).getTime() < Date.now();

  const filtrati = reminders.filter((r) => {
    if (filtro === 'attivi') return r.status === 'attivo' && !isScaduto(r);
    if (filtro === 'scaduti') return isScaduto(r);
    if (filtro === 'completati') return r.status === 'completato';
    return true;
  }).sort((a, b) => a.dueAt.localeCompare(b.dueAt));

  const countScaduti = reminders.filter(isScaduto).length;
  const countAttivi = reminders.filter((r) => r.status === 'attivo' && !isScaduto(r)).length;
  const countCompletati = reminders.filter((r) => r.status === 'completato').length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Reminder & Promemoria</h2>
          <p className="text-xs text-zinc-400">Non perdere scadenze, appuntamenti e abitudini ricorrenti</p>
        </div>
        <Button onClick={() => apriModale()}>+ Nuovo reminder</Button>
      </div>

      {/* Banner Notifiche Browser con spiegazione dei limiti */}
      {isNotificationSupported() && notifPermission !== 'granted' && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">🔔 Ricevi notifiche locali sul tuo browser</p>
            <p className="text-amber-300/80">
              Nota: le notifiche locali funzionano quando la scheda di MyLife Hub è aperta nel browser. Se chiusa, troverai i promemoria evidenziati come &ldquo;Scaduti&rdquo; o &ldquo;Oggi&rdquo; al tuo rientro.
            </p>
          </div>
          <Button variant="ghost" onClick={attivaNotifiche} className="shrink-0 border border-amber-500/40 text-amber-200 hover:bg-amber-950/40">
            Attiva notifiche
          </Button>
        </div>
      )}

      {/* Filtri */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFiltro('attivi')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            filtro === 'attivi'
              ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
              : 'bg-surface-2 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Attivi ({countAttivi})
        </button>
        <button
          onClick={() => setFiltro('scaduti')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            filtro === 'scaduti'
              ? 'bg-red-950/50 text-red-300 border border-red-500/30'
              : 'bg-surface-2 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Scaduti ({countScaduti})
        </button>
        <button
          onClick={() => setFiltro('completati')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            filtro === 'completati'
              ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/30'
              : 'bg-surface-2 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Completati ({countCompletati})
        </button>
        <button
          onClick={() => setFiltro('tutti')}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
            filtro === 'tutti'
              ? 'bg-zinc-700 text-zinc-100'
              : 'bg-surface-2 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Tutti ({reminders.length})
        </button>
      </div>

      {/* Lista */}
      {reminders.length === 0 ? (
        <EmptyState
          title="Nessun reminder presente"
          description="Aggiungi il tuo primo promemoria per scadenze importanti o abitudini quotidiane."
        />
      ) : filtrati.length === 0 ? (
        <EmptyState
          title="Nessun promemoria in questa sezione"
          description="Seleziona un'altra categoria per visualizzare i tuoi reminder."
        />
      ) : (
        <div className="space-y-2">
          {filtrati.map((r) => {
            const u = urgenza(r);
            const scaduto = isScaduto(r);
            const completato = r.status === 'completato';

            return (
              <div
                key={r.id}
                className={`flex items-center gap-3 rounded-xl border p-3.5 transition-all ${
                  scaduto
                    ? 'border-red-900/60 bg-red-950/15'
                    : completato
                    ? 'border-border-soft bg-surface-2/40 opacity-60'
                    : 'border-border-soft bg-surface-2 hover:border-zinc-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={completato}
                  onChange={() => toggleStato(r)}
                  className="h-4 w-4 rounded accent-emerald-500 cursor-pointer"
                  title={
                    completato
                      ? 'Riapri reminder'
                      : r.recurrence !== 'mai'
                      ? 'Completa occorrenza e avanza alla successiva'
                      : 'Segna come completato'
                  }
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p
                      className={`text-sm font-medium ${
                        completato ? 'line-through text-zinc-400' : 'text-zinc-100'
                      }`}
                    >
                      {r.title}
                    </p>
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${u.classe}`}
                    >
                      {u.testo}
                    </span>
                  </div>

                  {r.description && (
                    <p className="mt-0.5 text-xs text-zinc-400">{r.description}</p>
                  )}

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500">
                    <span>📅 {formattaData(r.dueAt)}</span>
                    {r.recurrence !== 'mai' && (
                      <span className="rounded bg-surface-3 px-1.5 py-0.5 text-zinc-400">
                        🔄 {ETICHETTA_RICORRENZA[r.recurrence]}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => apriModale(r)}
                    className="rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-surface-3 hover:text-zinc-200"
                    title="Modifica"
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => deleteReminder(r.id)}
                    className="rounded-lg px-2 py-1 text-xs text-red-400 hover:bg-red-900/40"
                    title="Elimina"
                  >
                    ✕
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modale Reminder */}
      <Modal
        open={modalOpen}
        title={editing ? 'Modifica reminder' : 'Nuovo reminder'}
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
            <Label>Titolo promemoria</Label>
            <Input
              value={titolo}
              onChange={(e) => setTitolo(e.target.value)}
              placeholder="es. Pagare bolletta luce, Chiamare il medico..."
              autoFocus
            />
          </div>

          <div>
            <Label>Descrizione (opzionale)</Label>
            <Textarea
              rows={2}
              value={descrizione}
              onChange={(e) => setDescrizione(e.target.value)}
              placeholder="Dettagli aggiuntivi, note o memo..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Data scadenza</Label>
              <Input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                required
              />
            </div>

            <div>
              <Label>Ora</Label>
              <Input
                type="time"
                value={ora}
                onChange={(e) => setOra(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Ripetizione / Ricorrenza</Label>
            <select
              value={ricorrenza}
              onChange={(e) => setRicorrenza(e.target.value)}
              className="w-full rounded-lg border border-border-soft bg-surface-2 px-3 py-2 text-sm text-zinc-100"
            >
              {RICORRENZE.map((rec) => (
                <option key={rec} value={rec}>
                  {ETICHETTA_RICORRENZA[rec]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border-soft">
            <Button variant="ghost" type="button" onClick={() => setModalOpen(false)}>
              Annulla
            </Button>
            <Button type="submit">{editing ? 'Salva modifiche' : 'Crea reminder'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
