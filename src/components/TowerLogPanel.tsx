import {ArrowUpRight} from 'lucide-react';
import type {MessageSeverity, TowerMessageDTO} from '../types/atc';

interface TowerLogPanelProps {
  messages: TowerMessageDTO[];
  onOpenFullLog: () => void;
}

function severityLabel(severity: MessageSeverity): {
  text: string;
  className: string;
} {
  switch (severity) {
    case 'EMERGENCY':
      return {text: 'Emergency', className: 'font-semibold text-red-700'};
    case 'WARNING':
      return {text: 'Diverted', className: 'font-semibold text-amber-700'};
    case 'CLEARANCE':
      return {text: 'Cleared', className: 'font-medium text-blue-700'};
    case 'COMPLETE':
      return {text: 'Complete', className: 'font-medium text-emerald-700'};
    default:
      return {text: 'Request', className: 'text-slate-500'};
  }
}

export function TowerLogPanel({messages, onOpenFullLog}: TowerLogPanelProps) {
  const recent = messages.slice(0, 12);

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Tower Communications
          </h3>
        </div>
        <button
          type="button"
          onClick={onOpenFullLog}
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 transition-colors hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          <span>View All</span>
          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      {recent.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500 sm:px-5">
          Tower dispatch messages will appear here as flights request clearance.
        </div>
      ) : (
        <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
          {recent.map((msg) => {
            const badge = severityLabel(msg.severity);
            return (
              <li
                key={msg.id}
                className="flex flex-col gap-1 px-4 py-2.5 text-xs sm:flex-row sm:items-baseline sm:gap-3 sm:px-5"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-slate-400 tabular-nums">
                    T{String(msg.tick).padStart(2, '0')}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className={`w-20 shrink-0 ${badge.className}`}>
                    {badge.text}
                  </span>
                </div>
                <span className="text-slate-700 leading-relaxed">
                  {msg.message}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
