import { useState, useEffect, useRef } from 'react';
import { useDataStore } from '@/store/dataStore';
import { useUiStore } from '@/store/uiStore';
import { Button } from '@/components/ui/Button';
import { api } from '@/lib/api';

interface BackupMeta {
  app?: string;
  version?: string;
  exportedAt?: string;
  counts?: Record<string, number>;
  data?: unknown;
}

export function SettingsPage() {
  const {
    tasks,
    projects,
    ideas,
    media,
    readings,
    reminders,
    plans,
    sessions,
    fetchAllData,
  } = useDataStore();

  const setError = useUiStore((s) => s.setError);

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewMeta, setPreviewMeta] = useState<BackupMeta | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Esportazione diretta
  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await api.get<BackupMeta>('/api/backup/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `mylife-hub-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError('Errore durante il download del backup');
    } finally {
      setExporting(false);
    }
  };

  // Selezione file da importare con anteprima
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportSuccess(null);
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      setPreviewMeta(null);
      return;
    }

    if (!file.name.endsWith('.json')) {
      setError('Seleziona un file JSON valido');
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (!json.data) {
          setError('Il file non ha la struttura corretta di MyLife Hub');
          setSelectedFile(null);
          setPreviewMeta(null);
          return;
        }
        setPreviewMeta(json);
      } catch {
        setError('Impossibile interpretare il file JSON');
        setSelectedFile(null);
        setPreviewMeta(null);
      }
    };
    reader.readAsText(file);
  };

  // Esecuzione dell'importazione
  const handleConfirmImport = async () => {
    if (!previewMeta) return;

    if (
      !window.confirm(
        'Attenzione: il ripristino sovrascriverà tutti i dati correnti con quelli contenuti nel file di backup. Vuoi procedere?'
      )
    ) {
      return;
    }

    setImporting(true);
    try {
      await api.post('/api/backup/import', previewMeta);
      setImportSuccess('Dati ripristinati con successo!');
      setSelectedFile(null);
      setPreviewMeta(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchAllData();
    } catch {
      setError('Errore durante il ripristino dei dati');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Intestazione */}
      <div>
        <h1 className="text-xl font-bold tracking-tight">Impostazioni & Backup</h1>
        <p className="text-sm text-zinc-400">
          Gestisci l'esportazione, il ripristino dei tuoi dati e visualizza lo stato dell'archivio.
        </p>
      </div>

      {/* Sezione Statistiche Archivio */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
          Panoramica Archivio Locale
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-accent">{tasks.length}</span>
            <p className="mt-1 text-xs text-zinc-400">To-do attivi</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-zinc-100">{projects.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Progetti</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-zinc-100">{ideas.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Idee appuntate</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-zinc-100">{reminders.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Reminder</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-zinc-100">{media.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Film / Serie / Anime</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-zinc-100">{readings.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Libri & Manga</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-zinc-100">{plans.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Schede Palestra</p>
          </div>
          <div className="rounded-xl border border-border-soft bg-surface-2 p-3 text-center">
            <span className="text-2xl font-bold text-accent">{sessions.length}</span>
            <p className="mt-1 text-xs text-zinc-400">Allenamenti svolti</p>
          </div>
        </div>
      </section>

      {/* Sezione Backup & Esportazione */}
      <section className="space-y-4 rounded-xl border border-border-soft bg-surface-2 p-5">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">Esporta Backup Dati (JSON)</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Scarica una copia completa di tutti i tuoi dati (task, schede palestra, allenamenti, media, libri, idee, promemoria e progetti) in formato JSON locale.
          </p>
        </div>
        <div>
          <Button onClick={handleExport} disabled={exporting}>
            {exporting ? 'Generazione in corso...' : '📥 Scarica Backup Completo (.json)'}
          </Button>
        </div>
      </section>

      {/* Sezione Ripristino / Import */}
      <section className="space-y-4 rounded-xl border border-border-soft bg-surface-2 p-5">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">Ripristina da Backup (JSON)</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Seleziona un file precedentemente esportato da MyLife Hub per ripristinare il tuo database.
          </p>
        </div>

        {importSuccess && (
          <div className="rounded-lg bg-emerald-900/40 border border-emerald-700/60 p-3 text-xs text-emerald-200">
            ✓ {importSuccess}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-surface-3 file:px-3 file:py-2 file:text-xs file:font-medium file:text-zinc-200 hover:file:bg-border-soft cursor-pointer"
          />
        </div>

        {previewMeta && (
          <div className="space-y-3 rounded-lg border border-border-soft bg-surface-3 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-zinc-200">
                Anteprima: {selectedFile?.name || 'File backup'}
              </span>
              <span className="text-zinc-400">
                Esportato il:{' '}
                {previewMeta.exportedAt
                  ? new Date(previewMeta.exportedAt).toLocaleString('it-IT')
                  : 'N/D'}
              </span>
            </div>
            {previewMeta.counts && (
              <div className="grid grid-cols-2 gap-2 text-zinc-300 sm:grid-cols-4">
                <span>To-do: {previewMeta.counts.tasks ?? 0}</span>
                <span>Progetti: {previewMeta.counts.projects ?? 0}</span>
                <span>Idee: {previewMeta.counts.ideas ?? 0}</span>
                <span>Reminder: {previewMeta.counts.reminders ?? 0}</span>
                <span>Media: {previewMeta.counts.media ?? 0}</span>
                <span>Letture: {previewMeta.counts.readings ?? 0}</span>
                <span>Schede: {previewMeta.counts.workoutPlans ?? 0}</span>
                <span>Allenamenti: {previewMeta.counts.workoutSessions ?? 0}</span>
              </div>
            )}
            <div className="pt-2">
              <Button
                variant="danger"
                onClick={handleConfirmImport}
                disabled={importing}
                className="text-xs"
              >
                {importing ? 'Ripristino in corso...' : '⚠️ Conferma e Ripristina Dati'}
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Info Sistema */}
      <section className="rounded-xl border border-border-soft bg-surface-2 p-5 text-xs text-zinc-400 space-y-2">
        <h3 className="font-semibold text-zinc-300">Architettura & Privacy</h3>
        <p>
          MyLife Hub è progettato come un'applicazione single-user ad alte prestazioni. I dati risiedono esclusivamente nel tuo database SQLite locale (<code className="rounded bg-surface-3 px-1 py-0.5 text-zinc-300">prisma/dev.db</code>).
        </p>
        <p>
          Nessuna informazione viene trasmessa a servizi terzi o cloud esterni. Esegui backup regolari per preservare i tuoi dati.
        </p>
      </section>
    </div>
  );
}