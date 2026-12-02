import {AlertTriangle, PlaneLanding, PlaneTakeoff} from 'lucide-react';
import type {RunwayDTO} from '../types/atc';

interface RunwayGridProps {
  runways: RunwayDTO[];
}

export function RunwayGrid({runways}: RunwayGridProps) {
  const gridCols =
    runways.length === 1
      ? 'grid-cols-1'
      : runways.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : runways.length === 3
          ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  return (
    <section aria-labelledby="runways-heading">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="runways-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Runways
        </h2>
        <span className="text-xs text-slate-500 tabular-nums">
          {runways.filter((r) => r.isFree).length} of {runways.length} free
          <span aria-hidden="true"> · </span>3 ticks per clearance
        </span>
      </div>

      <div className={`grid gap-4 ${gridCols}`}>
        {runways.map((runway) => {
          const flight = runway.currentFlight;
          const isOccupied = !runway.isFree && flight !== null;
          const isEmergency = Boolean(flight?.emergency);
          const elapsed = isOccupied
            ? Math.max(0, runway.totalTicks - runway.ticksLeft)
            : 0;
          const progressPct = isOccupied
            ? Math.round((elapsed / runway.totalTicks) * 100)
            : 0;

          return (
            <div
              key={runway.id}
              className={`rounded-xl border p-4 transition-colors ${
                !isOccupied
                  ? 'border-slate-200 bg-white'
                  : isEmergency
                    ? 'border-red-300 bg-red-50/40'
                    : 'border-amber-200 bg-amber-50/30'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-xs font-semibold tracking-tight text-slate-500 tabular-nums">
                  RUNWAY {String(runway.id).padStart(2, '0')}
                </span>

                {!isOccupied ? (
                  <span className="text-xs font-medium text-emerald-700">
                    Free
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium ${
                      isEmergency ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    {isEmergency ? (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : flight.operation === 'LANDING' ? (
                      <PlaneLanding className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <PlaneTakeoff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isEmergency ? 'Emergency · ' : ''}
                      {flight.operation === 'LANDING' ? 'Landing' : 'Takeoff'}
                    </span>
                  </span>
                )}
              </div>

              {isOccupied ? (
                <div className="mt-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-lg font-semibold text-slate-900">
                      {flight.flightNumber}
                    </span>
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      {runway.ticksLeft} {runway.ticksLeft === 1 ? 'tick' : 'ticks'} left
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                    <span>{flight.airline}</span>
                    <span aria-hidden="true">·</span>
                    <span>{flight.flightType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{flight.extraInfo}</span>
                  </div>

                  <div
                    className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80"
                    role="progressbar"
                    aria-valuenow={elapsed}
                    aria-valuemin={0}
                    aria-valuemax={runway.totalTicks}
                    aria-label={`Runway ${runway.id} clearance progress`}
                  >
                    <div
                      className={`h-full transition-all duration-200 ${
                        isEmergency ? 'bg-red-600' : 'bg-amber-600'
                      }`}
                      style={{width: `${Math.max(15, progressPct)}%`}}
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm font-medium text-slate-700">
                    Clear for dispatch
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Awaiting next priority flight
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-3 flex items-center gap-1.5 opacity-40"
                  >
                    <span className="h-0.5 flex-1 bg-slate-300" />
                    <span className="h-0.5 w-3 bg-slate-400" />
                    <span className="h-0.5 w-3 bg-slate-400" />
                    <span className="h-0.5 w-3 bg-slate-400" />
                    <span className="h-0.5 flex-1 bg-slate-300" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
