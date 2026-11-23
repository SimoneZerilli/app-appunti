import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal';
import { useUiStore } from '@/store/uiStore';
import { IconGrid, IconBell, IconSearch } from '@/components/common/Icons';

/** Mappa percorsi -> etichetta breadcrumb */
const ROUTE_LABELS: Record<string, string> = {
  '/': 'Dashboard',
  '/todo': 'To-Do',
  '/palestra': 'Palestra',
  '/media': 'Media & Letture',
  '/letture': 'Media & Letture',
  '/idee': 'Idee',
  '/reminder': 'Reminder',
  '/progetti': 'Progetti',
  '/cestino': 'Cestino',
  '/impostazioni': 'Impostazioni',
};

/** Layout principale: sidebar su desktop, navbar inferiore su mobile. */
export function AppLayout() {
  const location = useLocation();
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const searchOpen = useUiStore((s) => s.searchOpen);
  const openSearch = useUiStore((s) => s.openSearch);
  const closeSearch = useUiStore((s) => s.closeSearch);

  // Scorciatoia globale per la ricerca Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openSearch]);

  const currentLabel = ROUTE_LABELS[location.pathname] || 'Workspace';

  return (
    <div className="flex h-screen overflow-hidden bg-surface text-zinc-100">
      {/* Modale Ricerca Globale */}
      <GlobalSearchModal open={searchOpen} onClose={closeSearch} />

      {/* Sidebar desktop */}
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {/* Sidebar mobile a scomparsa */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-xs" onClick={toggleSidebar} />
          <div className="absolute inset-y-0 left-0">
            <Sidebar />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Topbar desktop (Breadcrumbs & System Status) */}
        <header className="hidden lg:flex h-12 shrink-0 items-center justify-between border-b border-border-soft px-8 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <IconGrid className="h-3.5 w-3.5 text-zinc-500" />
            <span className="text-zinc-500">Workspace</span>
            <span className="text-zinc-600">/</span>
            <span className="font-medium text-zinc-200">{currentLabel}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <span>Dati aggiornati</span>
            </div>
            <button
              onClick={openSearch}
              className="rounded p-1 text-zinc-400 hover:bg-surface-3 hover:text-zinc-200 transition-colors"
              title="Notifiche"
            >
              <IconBell className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Topbar mobile */}
        <header className="flex items-center justify-between border-b border-border-soft bg-surface-2 px-4 py-3 lg:hidden">
          <div className="flex items-center gap-3">
            <button
              onClick={toggleSidebar}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-3 text-sm text-zinc-200 active:scale-95 transition-transform"
              aria-label="Apri menu"
            >
              ☰
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-white">
                <IconGrid className="h-3.5 w-3.5" />
              </div>
              <h1 className="text-sm font-bold text-white">
                MyLife <span className="text-blue-400">Hub</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full border border-border-soft bg-surface-3 px-2 py-0.5 text-[10px] text-zinc-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
              <span>Local DB</span>
            </span>
            <button
              onClick={openSearch}
              className="rounded-lg bg-surface-3 p-2 text-xs text-zinc-300 hover:bg-border-soft active:scale-95 transition-transform"
              aria-label="Cerca"
            >
              <IconSearch className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <MobileNav />
    </div>
  );
}
