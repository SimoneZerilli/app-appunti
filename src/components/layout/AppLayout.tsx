import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { GlobalSearchModal } from '@/components/common/GlobalSearchModal';
import { useUiStore } from '@/store/uiStore';
import { useDataStore } from '@/store/dataStore';
import { getNotificationPermission, showReminderNotification } from '@/lib/notifications';
import { IconGrid, IconBell, IconSearch, IconSun, IconMoon, IconCheck, IconArrowRight } from '@/components/common/Icons';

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
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const reminders = useDataStore((s) => s.reminders);
  const fetchReminders = useDataStore((s) => s.fetchReminders);
  const saveReminder = useDataStore((s) => s.saveReminder);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Carica promemoria globalmente e controlla notifiche browser in scadenza su qualunque pagina
  useEffect(() => {
    fetchReminders().catch(() => {});
  }, [fetchReminders]);

  useEffect(() => {
    if (getNotificationPermission() !== 'granted') return;
    const checkDueReminders = () => {
      const now = Date.now();
      reminders.forEach((r) => {
        if (r.status === 'attivo') {
          const time = new Date(r.dueAt).getTime();
          if (time <= now && now - time < 60000) {
            showReminderNotification(`Promemoria: ${r.title}`, {
              body: r.description ?? 'È il momento per questa attività!',
              tag: `reminder-${r.id}`,
            });
          }
        }
      });
    };
    const interval = setInterval(checkDueReminders, 30000);
    return () => clearInterval(interval);
  }, [reminders]);

  const activeReminders = reminders
    .filter((r) => r.status === 'attivo')
    .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());

  // Chiude il menu notifiche al click esterno o con Esc
  useEffect(() => {
    if (!notificationsOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [notificationsOpen]);

  // Sincronizza classe .dark sull'elemento root html
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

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
    <div className="flex h-screen overflow-hidden bg-surface text-zinc-900 dark:text-zinc-100">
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
            <Link
              to="/"
              className="flex items-center gap-2 text-zinc-500 hover:text-zinc-200 transition-colors"
              title="Torna alla Dashboard"
            >
              <IconGrid className="h-3.5 w-3.5" />
              <span>Workspace</span>
            </Link>
            <span className="text-zinc-600">/</span>
            <span className="font-medium text-zinc-200">{currentLabel}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              <span>Dati aggiornati</span>
            </div>
            {/* Tasto Luce / Notte ben visibile */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1.5 rounded-lg border border-border-soft bg-surface-2 px-2.5 py-1 text-xs font-medium text-zinc-300 hover:border-zinc-500 hover:text-white transition-all shadow-xs cursor-pointer"
              title={theme === 'dark' ? 'Passa alla modalità Giorno (Luce)' : 'Passa alla modalità Notte (Scura)'}
            >
              {theme === 'dark' ? (
                <>
                  <IconSun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Giorno</span>
                </>
              ) : (
                <>
                  <IconMoon className="h-3.5 w-3.5 text-blue-500" />
                  <span>Notte</span>
                </>
              )}
            </button>
            <div className="relative" ref={notificationsRef}>
              <button
                onClick={() => setNotificationsOpen((prev) => !prev)}
                className={`relative rounded-lg p-1.5 transition-colors cursor-pointer ${
                  notificationsOpen
                    ? 'bg-surface-3 text-white'
                    : 'text-zinc-400 hover:bg-surface-3 hover:text-zinc-200'
                }`}
                title="Promemoria e notifiche"
                aria-label="Promemoria e notifiche"
              >
                <IconBell className="h-4 w-4" />
                {activeReminders.length > 0 && (
                  <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-blue-500 ring-2 ring-surface" />
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border-soft bg-surface-2 shadow-2xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border-soft px-4 py-3">
                    <span className="text-xs font-semibold text-white">Notifiche & Promemoria</span>
                    <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                      {activeReminders.length} attivi
                    </span>
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-border-soft/60">
                    {activeReminders.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-zinc-500">
                        Nessun promemoria attivo al momento.
                      </div>
                    ) : (
                      activeReminders.slice(0, 6).map((rem) => (
                        <div
                          key={rem.id}
                          className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface-3/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-zinc-100 truncate">{rem.title}</p>
                            <p className="mt-0.5 text-[11px] text-blue-400">
                              {new Date(rem.dueAt).toLocaleString('it-IT', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          <button
                            onClick={() =>
                              saveReminder({
                                id: rem.id,
                                title: rem.title,
                                dueAt: rem.dueAt,
                                recurrence: rem.recurrence,
                                status: 'completato',
                              })
                            }
                            className="shrink-0 rounded-md border border-border-soft bg-surface-3 p-1 text-zinc-400 hover:border-emerald-500/40 hover:text-emerald-400 transition-colors"
                            title="Segna come completato"
                          >
                            <IconCheck className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  <Link
                    to="/reminder"
                    onClick={() => setNotificationsOpen(false)}
                    className="flex items-center justify-between border-t border-border-soft bg-surface-3/40 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-surface-3 hover:text-white transition-colors"
                  >
                    <span>Gestisci tutti i promemoria</span>
                    <IconArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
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
            <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-white">
                <IconGrid className="h-3.5 w-3.5" />
              </div>
              <h1 className="text-sm font-bold text-white">
                MyLife <span className="text-blue-400">Hub</span>
              </h1>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="flex items-center gap-1 rounded-lg border border-border-soft bg-surface-3 px-2 py-1 text-xs text-zinc-300 hover:text-white"
              title="Cambia tema Luce / Notte"
            >
              {theme === 'dark' ? (
                <>
                  <IconSun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="text-[11px] font-medium">Giorno</span>
                </>
              ) : (
                <>
                  <IconMoon className="h-3.5 w-3.5 text-blue-500" />
                  <span className="text-[11px] font-medium">Notte</span>
                </>
              )}
            </button>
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
