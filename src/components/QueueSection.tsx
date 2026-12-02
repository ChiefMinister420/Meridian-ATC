import {AlertTriangle, Trash2} from 'lucide-react';
import type {FlightDTO} from '../types/atc';

interface QueueSectionProps {
  title: string;
  subtitle: string;
  flights: FlightDTO[];
  emptyDescription: string;
  onWithdrawFlight: (id: number) => Promise<void>;
  onLoadSamples?: () => Promise<void>;
  showSampleAction?: boolean;
}

export function QueueSection({
  title,
  subtitle,
  flights,
  emptyDescription,
  onWithdrawFlight,
  onLoadSamples,
  showSampleAction = false,
}: QueueSectionProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-baseline gap-2">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <span className="text-xs text-slate-500">{subtitle}</span>
        </div>
        <span className="font-mono text-xs text-slate-600 tabular-nums">
          {flights.length} {flights.length === 1 ? 'flight' : 'flights'}
        </span>
      </div>

      {flights.length === 0 ? (
        <div className="px-4 py-8 text-center sm:px-5">
          <p className="text-sm text-slate-600">{emptyDescription}</p>
          {showSampleAction && onLoadSamples && (
            <button
              type="button"
              onClick={onLoadSamples}
              className="mt-3 inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              Load Sample Flights
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile stacked view */}
          <ul className="divide-y divide-slate-200 sm:hidden">
            {flights.map((flight) => (
              <li
                key={flight.id}
                className={`px-4 py-3.5 ${
                  flight.emergency ? 'bg-red-50/40' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-slate-900">
                        {flight.flightNumber}
                      </span>
                      <span className="text-xs text-slate-600">
                        {flight.airline}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span>{flight.flightType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{flight.extraInfo}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-700">
                        {flight.fuel} min fuel
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onWithdrawFlight(flight.id)}
                    aria-label={`Withdraw ${flight.flightNumber}`}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  {flight.emergency ? (
                    <span className="inline-flex items-center gap-1 font-medium text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Emergency · Low Fuel</span>
                    </span>
                  ) : (
                    <span className="text-slate-500">Waiting for runway</span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop & tablet table view */}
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
                    Type
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Fuel
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Manifest
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Status
                  </th>
                  <th scope="col" className="py-2.5 pl-3 pr-5 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {flights.map((flight) => (
                  <tr
                    key={flight.id}
                    className={`transition-colors hover:bg-slate-50/80 ${
                      flight.emergency ? 'bg-red-50/35' : ''
                    }`}
                  >
                    <td className="py-2.5 pl-5 pr-3 font-mono text-xs font-semibold text-slate-900">
                      {flight.flightNumber}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-700">
                      {flight.airline}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">
                      {flight.flightType}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono text-xs tabular-nums ${
                        flight.emergency
                          ? 'font-semibold text-red-700'
                          : 'text-slate-700'
                      }`}
                    >
                      {flight.fuel}m
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 tabular-nums">
                      {flight.extraInfo}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {flight.emergency ? (
                        <span className="inline-flex items-center gap-1 font-medium text-red-700">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Emergency</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">Waiting</span>
                      )}
                    </td>
                    <td className="py-1.5 pl-3 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => onWithdrawFlight(flight.id)}
                        title={`Withdraw ${flight.flightNumber}`}
                        aria-label={`Withdraw ${flight.flightNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
