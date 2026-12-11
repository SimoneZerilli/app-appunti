import { useEffect, useState } from 'react';
import { useDataStore } from '@/store/dataStore';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconTrash, IconRefresh } from '@/components/common/Icons';
import type { TrashEntity, TrashItem } from '@/lib/types';

const ENTITY_LABELS: Record<TrashEntity, string> = {
  task: 'To-do',
  media: 'Media',
  reading: 'Lettura',
  idea: 'Idea',
  reminder: 'Reminder',
  project: 'Progetto',
  workoutPlan: 'Palestra',
};

export function TrashPage() {
  const {
    trashItems,
    fetchTrash,
    restoreTrashItem,
    permanentlyDeleteTrashItem,
    emptyTrash,
    loading,
  } = useDataStore();

  const [selectedEntity, setSelectedEntity] = useState<TrashEntity | 'tutti'>('tutti');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    fetchTrash();
  }, [fetchTrash]);

  const filteredItems = trashItems.filter((item) =>
    selectedEntity === 'tutti' ? true : item.entity === selectedEntity
  );

  const handleRestore = async (entity: TrashEntity, id: string) => {
    setIsProcessing(true);
    try {
      await restoreTrashItem(entity, id);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeletePermanent = async (item: TrashItem) => {
    const nome = item.title || item.name || 'questo elemento';
    if (!window.confirm(`Sei sicuro di voler eliminare definitivamente "${nome}"? L'azione non potrà essere annullata.`)) {
      return;
    }
    setIsProcessing(true);
    try {
      await permanentlyDeleteTrashItem(item.entity, item.id);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEmptyTrash = async () => {
    if (trashItems.length === 0) return;
    if (
      !window.confirm(
        `Sei sicuro di voler svuotare il cestino? Verranno eliminati definitivamente ${trashItems.length} elementi.`
      )
    ) {
      return;
    }
    setIsProcessing(true);
    try {
      await emptyTrash();
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Cestino</h1>
          <p className="text-sm text-zinc-400">
            Elementi eliminati. Puoi ripristinarli oppure rimuoverli definitivamente.
          </p>
        </div>
        {trashItems.length > 0 && (
          <Button
            variant="danger"
            onClick={handleEmptyTrash}
            disabled={isProcessing}
            className="self-start sm:self-auto flex items-center gap-1.5"
          >
            <IconTrash className="h-4 w-4" />
            <span>Svuota cestino ({trashItems.length})</span>
          </Button>
        )}
      </div>

      {/* Filtri */}
      <div className="flex flex-wrap gap-1.5 border-b border-border-soft pb-3 text-xs">
        <button
          onClick={() => setSelectedEntity('tutti')}
          className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
            selectedEntity === 'tutti'
              ? 'bg-accent text-white'
              : 'bg-surface-3 text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Tutti ({trashItems.length})
        </button>
        {(['task', 'project', 'idea', 'media', 'reading', 'reminder', 'workoutPlan'] as TrashEntity[]).map(
          (entity) => {
            const count = trashItems.filter((i) => i.entity === entity).length;
            if (count === 0 && selectedEntity !== entity) return null;
            return (
              <button
                key={entity}
                onClick={() => setSelectedEntity(entity)}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
                  selectedEntity === entity
                    ? 'bg-accent text-white'
                    : 'bg-surface-3 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {ENTITY_LABELS[entity]} ({count})
              </button>
            );
          }
        )}
      </div>

      {/* Lista Elementi */}
      {loading && trashItems.length === 0 ? (
        <div className="py-12 text-center text-sm text-zinc-400">Caricamento cestino...</div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="Il cestino è vuoto"
          description={
            selectedEntity === 'tutti'
              ? 'Non ci sono elementi eliminati al momento.'
              : `Nessun elemento di tipo "${ENTITY_LABELS[selectedEntity]}" nel cestino.`
          }
        />
      ) : (
        <div className="divide-y divide-border-soft rounded-xl border border-border-soft bg-surface-2">
          {filteredItems.map((item) => {
            const displayTitle = item.title || item.name || 'Senza titolo';
            const dateStr = item.deletedAt
              ? new Date(item.deletedAt).toLocaleString('it-IT', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Data non nota';

            return (
              <div
                key={`${item.entity}-${item.id}`}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[11px] font-medium text-zinc-300">
                      {ENTITY_LABELS[item.entity]}
                    </span>
                    <h3 className="text-sm font-semibold text-zinc-100">{displayTitle}</h3>
                  </div>
                  {item.description && (
                    <p className="line-clamp-1 text-xs text-zinc-400">{item.description}</p>
                  )}
                  <p className="text-[11px] text-zinc-500">Eliminato il {dateStr}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                  <Button
                    variant="ghost"
                    onClick={() => handleRestore(item.entity, item.id)}
                    disabled={isProcessing}
                    className="text-xs flex items-center gap-1"
                  >
                    <IconRefresh className="h-3.5 w-3.5" />
                    <span>Ripristina</span>
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => handleDeletePermanent(item)}
                    disabled={isProcessing}
                    className="text-xs"
                  >
                    Elimina
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}