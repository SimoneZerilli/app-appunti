import { NavLink } from 'react-router-dom';
import { useUiStore } from '@/store/uiStore';
import { useDataStore } from '@/store/dataStore';
import {
  IconGrid,
  IconCheckSquare,
  IconDumbbell,
  IconTv,
  IconBook,
  IconLightbulb,
  IconBell,
  IconFolder,
  IconTrash,
  IconGear,
  IconSearch,
  IconSparkle,
} from '@/components/common/Icons';

/** Navigazione laterale desktop in stile Linear / Raycast. */
export function Sidebar() {
  const closeSidebar = useUiStore((s) => s.closeSidebar);
  const openSearch = useUiStore((s) => s.openSearch);
  const { tasks, readings, reminders } = useDataStore();

  // Calcolo badge dinamici
  const todoCount = tasks.filter((t) => t.status !== 'completata').length;
  const readingCount = readings.filter((r) => r.status === 'in_corso').length;
  const reminderCount = reminders.filter((r) => r.status === 'attivo').length;

  const NAV_CONFIG = [
    { path: '/', label: 'Dashboard', icon: IconGrid, badge: '01' },
    { path: '/todo', label: 'To-Do', icon: IconCheckSquare, badge: todoCount > 0 ? (todoCount < 10 ? `0${todoCount}` : `${todoCount}`) : undefined },
    { path: '/palestra', label: 'Palestra', icon: IconDumbbell },
    { path: '/media', label: 'Media Tracker', icon: IconTv },
    { path: '/letture', label: 'Letture', icon: IconBook, badge: readingCount > 0 ? `0${readingCount}` : undefined },
    { path: '/idee', label: 'Idee', icon: IconLightbulb },
    { path: '/reminder', label: 'Reminder', icon: IconBell, badge: reminderCount > 0 ? `0${reminderCount}` : undefined },
    { path: '/progetti', label: 'Progetti', icon: IconFolder },
    { path: '/cestino', label: 'Cestino', icon: IconTrash },
  ];

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-border-soft bg-surface-2 text-zinc-300 select-none">
      {/* Intestazione Brand & Status */}
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-md shadow-blue-600/30">
            <IconGrid className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white">
              MyLife <span className="text-blue-400">Hub</span>
            </h1>
          </div>
        </div>

        {/* Pill status locale */}
        <div className="mt-3 flex items-center gap-1.5 rounded-full border border-border-soft bg-surface-3/60 px-2.5 py-1 text-[11px] text-zinc-400 w-fit">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
          </span>
          <span>Single-user · Local DB</span>
        </div>
      </div>

      {/* Quick Search Button con scorciatoia ⌘K */}
      <div className="px-3 py-2">
        <button
          onClick={() => {
            closeSidebar();
            openSearch();
          }}
          className="group flex w-full items-center justify-between rounded-lg border border-border-soft bg-surface-3/70 px-3 py-2 text-xs text-zinc-400 transition-all hover:border-zinc-700 hover:bg-surface-3 hover:text-zinc-200"
        >
          <div className="flex items-center gap-2">
            <IconSearch className="h-3.5 w-3.5 text-zinc-400 group-hover:text-zinc-200" />
            <span className="text-xs">Quick search or action...</span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="rounded bg-surface-2/80 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 border border-border-soft/60">
              ⌘K
            </kbd>
          </div>
        </button>
      </div>

      {/* Navigazione Principale */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
        <div>
          <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            Workspace
          </div>
          <nav className="flex flex-col gap-0.5">
            {NAV_CONFIG.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    `group flex items-center justify-between rounded-lg px-3 py-2 text-xs transition-all ${
                      isActive
                        ? 'bg-blue-600/15 font-medium text-white border border-blue-500/30'
                        : 'text-zinc-400 hover:bg-surface-3/80 hover:text-zinc-200 border border-transparent'
                    }`
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-zinc-400 group-hover:text-zinc-200" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 border border-border-soft/50">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Box Ispirazionale */}
        <div className="rounded-xl border border-blue-500/20 bg-blue-950/15 p-3 text-xs text-zinc-400">
          <div className="flex items-center gap-2 text-blue-400 font-medium">
            <IconSparkle className="h-3.5 w-3.5" />
            <span>Il tuo spazio. Il tuo ritmo.</span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500">Un piccolo passo, ogni giorno.</p>
        </div>
      </div>

      {/* Footer Utente e Impostazioni */}
      <div className="border-t border-border-soft p-3">
        <div className="flex items-center justify-between rounded-lg p-2 hover:bg-surface-3/50 transition-colors">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-xs font-semibold text-white">
              S
            </div>
            <div>
              <p className="text-xs font-medium text-zinc-200 leading-tight">Simone</p>
              <p className="text-[10px] text-zinc-500 leading-tight">Spazio personale</p>
            </div>
          </div>
          <NavLink
            to="/impostazioni"
            className="rounded p-1 text-zinc-500 hover:bg-surface-3 hover:text-zinc-300 transition-colors"
            title="Impostazioni"
          >
            <IconGear className="h-4 w-4" />
          </NavLink>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 px-2 text-[10px] text-zinc-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
          <span>Tutto salvato in locale</span>
        </div>
      </div>
    </aside>
  );
}
