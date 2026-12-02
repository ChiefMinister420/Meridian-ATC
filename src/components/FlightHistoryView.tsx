import {useEffect, useState} from 'react';
import {Search} from 'lucide-react';
import {fetchFlightHistory} from '../api/atcClient';
import type {FlightDTO, FlightStatus} from '../types/atc';

interface FlightHistoryViewProps {
  liveVersion: number;
}

const STATUS_FILTERS: Array<{value: string; label: string}> = [
  {value: 'ALL', label: 'All Flights'},
  {value: 'LANDED', label: 'Landed'},
  {value: 'TAKEN_OFF', label: 'Taken Off'},
  {value: 'DIVERTED', label: 'Diverted'},
  {value: 'ON_RUNWAY', label: 'On Runway'},
  {value: 'QUEUED', label: 'Queued'},
];

function statusText(status: FlightStatus): {label: string; className: string} {
  switch (status) {
    case 'LANDED':
      return {label: 'Landed', className: 'font-medium text-emerald-700'};
    case 'TAKEN_OFF':
      return {label: 'Taken Off', className: 'font-medium text-emerald-700'};
    case 'DIVERTED':
      return {label: 'Diverted', className: 'font-semibold text-red-700'};
    case 'ON_RUNWAY':
      return {label: 'On Runway', className: 'font-medium text-amber-700'};
    default:
      return {label: 'Queued', className: 'text-slate-600'};
  }
}

export function FlightHistoryView({liveVersion}: FlightHistoryViewProps) {
  const [status, setStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const [flights, setFlights] = useState<FlightDTO[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const rows = await fetchFlightHistory({status, query});
        if (active) {
          setFlights(rows);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load flight history.',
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
  }, [status, query, liveVersion]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Flight Database Archive
          </h1>
          <p className="text-xs text-slate-500">
            Complete record of active, completed, and diverted flights stored in SQLite.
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
            placeholder="Filter by flight or airline..."
            aria-label="Filter flights"
            className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
        {STATUS_FILTERS.map((filter) => {
          const active = status === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatus(filter.value)}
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
                <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
                <div className="h-4 flex-1 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : flights.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            No flights recorded for this filter yet.
          </div>
        ) : (
          <>
            {/* Mobile view */}
            <ul className="divide-y divide-slate-200 sm:hidden">
              {flights.map((flight) => {
                const st = statusText(flight.status);
                return (
                  <li key={flight.id} className="px-4 py-3.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {flight.flightNumber}
                      </span>
                      <span className={`text-xs ${st.className}`}>
                        {st.label}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-600">
                      <span>{flight.airline}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {flight.operation === 'LANDING' ? 'Landing' : 'Takeoff'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{flight.flightType}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 tabular-nums">
                      <span>{flight.extraInfo}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Fuel {flight.fuel}/{flight.initialFuel}m
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop & tablet table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th scope="col" className="py-2.5 pl-5 pr-3">
                      Flight
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Airline
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Operation
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Type
                    </th>
                    <th scope="col" className="px-3 py-2.5">
                      Manifest
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Fuel
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-right">
                      Ticks
                    </th>
                    <th scope="col" className="py-2.5 pl-3 pr-5">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {flights.map((flight) => {
                    const st = statusText(flight.status);
                    return (
                      <tr
                        key={flight.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td className="py-2.5 pl-5 pr-3 font-mono text-xs font-semibold text-slate-900">
                          {flight.flightNumber}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-700">
                          {flight.airline}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">
                          {flight.operation === 'LANDING'
                            ? 'Landing'
                            : 'Takeoff'}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">
                          {flight.flightType}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600 tabular-nums">
                          {flight.extraInfo}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                          {flight.fuel}/{flight.initialFuel}m
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-slate-500">
                          {flight.completedAtTick !== null
                            ? `T${flight.queuedAtTick}–T${flight.completedAtTick}`
                            : `T${flight.queuedAtTick}–`}
                        </td>
                        <td className={`py-2.5 pl-3 pr-5 text-xs ${st.className}`}>
                          {st.label}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
