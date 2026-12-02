import {useState} from 'react';
import {AlertCircle, Plus} from 'lucide-react';
import type {CreateFlightInput, FlightOperation, FlightType} from '../types/atc';

interface FlightRequestFormProps {
  onSubmitFlight: (input: CreateFlightInput) => Promise<void>;
  onLoadSamples: () => Promise<void>;
  isLoadingSamples: boolean;
}

export function FlightRequestForm({
  onSubmitFlight,
  onLoadSamples,
  isLoadingSamples,
}: FlightRequestFormProps) {
  const [flightNumber, setFlightNumber] = useState('');
  const [airline, setAirline] = useState('');
  const [flightType, setFlightType] = useState<FlightType>('Passenger');
  const [operation, setOperation] = useState<FlightOperation>('LANDING');
  const [fuel, setFuel] = useState('30');
  const [details, setDetails] = useState('150');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTypeChange = (nextType: FlightType) => {
    setFlightType(nextType);
    if (nextType === 'Passenger' && details === '20') {
      setDetails('150');
    } else if (nextType === 'Cargo' && details === '150') {
      setDetails('20');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const parsedFuel = Number(fuel.trim());
    const parsedDetails = Number(details.trim());

    if (!flightNumber.trim()) {
      setError('Flight number is required (e.g. AI101).');
      return;
    }
    if (!airline.trim()) {
      setError('Airline name cannot be empty.');
      return;
    }
    if (!Number.isInteger(parsedFuel) || parsedFuel <= 0) {
      setError('Fuel must be a positive whole number in minutes.');
      return;
    }
    if (!Number.isInteger(parsedDetails) || parsedDetails < 0) {
      setError(
        flightType === 'Passenger'
          ? 'Passenger count must be a non-negative whole number.'
          : 'Cargo weight must be a non-negative whole number.',
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitFlight({
        flightNumber: flightNumber.trim().toUpperCase(),
        airline: airline.trim(),
        flightType,
        operation,
        fuel: parsedFuel,
        details: parsedDetails,
      });
      setFlightNumber('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to add flight request.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="new-flight-heading"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2
          id="new-flight-heading"
          className="text-base font-semibold text-slate-900"
        >
          New Flight Request
        </h2>
        <span className="text-xs text-slate-500">Dispatch Entry</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <label
              htmlFor="flight-number"
              className="block text-xs font-medium text-slate-700"
            >
              Flight Number
            </label>
            <input
              id="flight-number"
              type="text"
              value={flightNumber}
              onChange={(e) => setFlightNumber(e.target.value.toUpperCase())}
              placeholder="AI101"
              maxLength={12}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 uppercase placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <label
              htmlFor="airline"
              className="block text-xs font-medium text-slate-700"
            >
              Airline
            </label>
            <input
              id="airline"
              type="text"
              value={airline}
              onChange={(e) => setAirline(e.target.value)}
              placeholder="Air India"
              maxLength={60}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <span className="block text-xs font-medium text-slate-700">
              Flight Type
            </span>
            <div
              role="group"
              aria-label="Flight Type"
              className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(['Passenger', 'Cargo'] as const).map((typeOption) => {
                const selected = flightType === typeOption;
                return (
                  <button
                    key={typeOption}
                    type="button"
                    onClick={() => handleTypeChange(typeOption)}
                    className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {typeOption}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700">
              Operation
            </span>
            <div
              role="group"
              aria-label="Operation"
              className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  {value: 'LANDING', label: 'Landing'},
                  {value: 'TAKEOFF', label: 'Takeoff'},
                ] as const
              ).map((opOption) => {
                const selected = operation === opOption.value;
                return (
                  <button
                    key={opOption.value}
                    type="button"
                    onClick={() => setOperation(opOption.value)}
                    className={`min-h-[38px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opOption.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="fuel-minutes"
              className="block text-xs font-medium text-slate-700"
            >
              Fuel (min)
            </label>
            <input
              id="fuel-minutes"
              type="number"
              min={1}
              max={1440}
              step={1}
              value={fuel}
              onChange={(e) => setFuel(e.target.value)}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div>
            <label
              htmlFor="extra-details"
              className="block text-xs font-medium text-slate-700"
            >
              {flightType === 'Passenger' ? 'Passengers' : 'Cargo (tonnes)'}
            </label>
            <input
              id="extra-details"
              type="number"
              min={0}
              max={2000}
              step={1}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Landing flights burn 1 min fuel per tick and trigger emergency priority at 5 min or below.
        </p>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isSubmitting ? 'Adding Flight...' : 'Add Flight'}</span>
          </button>

          <button
            type="button"
            disabled={isLoadingSamples}
            onClick={onLoadSamples}
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          >
            {isLoadingSamples ? 'Loading Samples...' : 'Load Sample Flights'}
          </button>
        </div>
      </form>
    </section>
  );
}
