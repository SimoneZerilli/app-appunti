import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { useDataStore } from '@/store/dataStore';
import { useUiStore } from '@/store/uiStore';
import { Button } from '@/components/ui/Button';
import { IconCheck } from '@/components/common/Icons';
import { api } from '@/lib/api';

interface BackupMeta {
  app?: string;
  version?: string;
  exportedAt?: string;
  counts?: Record<string, number>;
  data?: unknown;
}

interface NetworkInfo {
  preferredAddress?: string | null;
  addresses: string[];
  clientPort: number;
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
  const [mobileUrl, setMobileUrl] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchAllData();
    api
      .get<NetworkInfo>('/api/network-info')
      .then(async (info) => {
        const port = window.location.port || String(info.clientPort || 5173);
        const preferredIp =
          info.preferredAddress ||
          info.addresses.find((ip) => ip.startsWith('192.168.1.') || ip.startsWith('192.168.0.')) ||
          info.addresses.find((ip) => !ip.startsWith('192.168.56.') && (ip.startsWith('192.168.') || ip.startsWith('10.'))) ||
          '192.168.1.104';
        const url = `http://${preferredIp}:${port}/`;
        setMobileUrl(url);
        const qr = await QRCode.toDataURL(url, {
          width: 160,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        });
        setQrDataUrl(qr);
      })
      .catch(async () => {
        const fallbackUrl = 'http://192.168.1.104:5173/';
        setMobileUrl(fallbackUrl);
        try {
          const qr = await QRCode.toDataURL(fallbackUrl, {
            width: 160,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' },
          });
          setQrDataUrl(qr);
        } catch {}
      });
  }, [fetchAllData]);

  const handleCopyMobileUrl = async () => {
    if (!mobileUrl) return;
    try {
      await navigator.clipboard.writeText(mobileUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {}
  };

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
            {exporting ? 'Generazione in corso...' : 'Scarica Backup Completo (.json)'}
          </Button>
        </div>
      </section>

      {/* Sezione Accesso Rapido da Cellulare (Wi-Fi) */}
      <section className="rounded-xl border border-border-soft bg-surface-2 p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2 max-w-md">
            <h2 className="text-base font-semibold text-zinc-100">Accesso Rapido da Cellulare (Wi-Fi)</h2>
            <p className="text-xs text-zinc-400">
              Connetti lo smartphone alla stessa rete Wi-Fi del computer e inquadra il QR code oppure apri questo indirizzo sul browser del telefono.
            </p>
            {mobileUrl ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <code className="rounded-lg border border-border-soft bg-surface-3 px-3 py-1.5 text-xs font-mono text-blue-400">
                  {mobileUrl}
                </code>
                <button
                  type="button"
                  onClick={handleCopyMobileUrl}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-soft bg-surface-3 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-blue-500/40 hover:text-white transition-colors"
                >
                  {copiedUrl ? (
                    <>
                      <IconCheck className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copiato</span>
                    </>
                  ) : (
                    <span>Copia link</span>
                  )}
                </button>
              </div>
            ) : (
              <p className="text-xs text-zinc-500">Nessun indirizzo di rete locale rilevato al momento.</p>
            )}
          </div>

          {qrDataUrl && (
            <div className="shrink-0 self-start sm:self-auto rounded-xl bg-white p-2.5 border border-border-soft shadow-sm">
              <img src={qrDataUrl} alt="QR Code accesso cellulare" className="h-32 w-32" />
            </div>
          )}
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
                {importing ? 'Ripristino in corso...' : 'Conferma e Ripristina Dati'}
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