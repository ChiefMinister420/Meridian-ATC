import {Pause, Play} from 'lucide-react';

export type AppView = 'operations' | 'history' | 'log';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  isRunning: boolean;
  isTogglingSimulation: boolean;
  onToggleSimulation: () => void;
}

const NAV_ITEMS: Array<{id: AppView; label: string}> = [
  {id: 'operations', label: 'Operations'},
  {id: 'history', label: 'Flight History'},
  {id: 'log', label: 'Tower Log'},
];

export function TopBar({
  activeView,
  onChangeView,
  isRunning,
  isTogglingSimulation,
  onToggleSimulation,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onChangeView('operations')}
          className="text-left text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
        >
          Meridian ATC
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'text-slate-900'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-900"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={isTogglingSimulation}
            onClick={onToggleSimulation}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60 ${
              isRunning
                ? 'bg-amber-600 text-white hover:bg-amber-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Pause Simulation</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Start Simulation</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
