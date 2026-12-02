import {useEffect, useState} from 'react';
import {Search} from 'lucide-react';
import {fetchTowerMessages} from '../api/atcClient';
import type {MessageSeverity, TowerMessageDTO} from '../types/atc';

interface TowerLogViewProps {
  liveVersion: number;
}

const SEVERITY_FILTERS: Array<{value: string; label: string}> = [
  {value: 'ALL', label: 'All Events'},
  {value: 'CLEARANCE', label: 'Clearances'},
  {value: 'EMERGENCY', label: 'Emergencies'},
  {value: 'WARNING', label: 'Diversions'},
  {value: 'COMPLETE', label: 'Completed'},
];

function formatSeverity(severity: MessageSeverity): {
  label: string;
  className: string;
} {
  switch (severity) {
    case 'EMERGENCY':
      return {label: 'Emergency', className: 'font-semibold text-red-700'};
    case 'WARNING':
      return {label: 'Diversion', className: 'font-semibold text-amber-700'};
    case 'CLEARANCE':
      return {label: 'Clearance', className: 'font-medium text-blue-700'};
    case 'COMPLETE':
      return {label: 'Completed', className: 'font-medium text-emerald-700'};
    default:
      return {label: 'Request', className: 'text-slate-500'};
  }
}

export function TowerLogView({liveVersion}: TowerLogViewProps) {
  const [severity, setSeverity] = useState('ALL');
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<TowerMessageDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const rows = await fetchTowerMessages({severity, query});
        if (active) {
          setMessages(rows);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load tower log.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [severity, query, liveVersion]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Tower Communications Log
          </h1>
          <p className="text-xs text-slate-500">
            Persisted dispatch requests, runway clearances, emergencies, and completions.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search flight or message..."
            aria-label="Search tower messages"
            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
        {SEVERITY_FILTERS.map((filter) => {
          const active = severity === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => setSeverity(filter.value)}
              className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white">
        {error ? (
          <div className="px-5 py-8 text-center text-sm text-red-600">
            {error}
          </div>
        ) : isLoading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center gap-4 px-5 py-3.5">
                <div className="h-3.5 w-10 animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 w-20 animate-pulse rounded bg-slate-200" />
                <div className="h-3.5 flex-1 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            No tower messages match the current filter.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {messages.map((msg) => {
              const info = formatSeverity(msg.severity);
              return (
                <li
                  key={msg.id}
                  className="flex flex-col gap-1 px-4 py-3 text-xs sm:flex-row sm:items-baseline sm:gap-4 sm:px-5"
                >
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-slate-400 tabular-nums">
                      Tick {String(msg.tick).padStart(2, '0')}
                    </span>
                    <span className={`w-20 ${info.className}`}>
                      {info.label}
                    </span>
                  </div>
                  <p className="flex-1 text-slate-800 leading-relaxed">
                    {msg.message}
                  </p>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
