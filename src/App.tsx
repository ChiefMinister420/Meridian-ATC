import {useCallback, useEffect, useState} from 'react';
import {AlertCircle, ChevronDown, ChevronUp, RotateCcw, StepForward} from 'lucide-react';
import {
  cancelFlight,
  createFlight,
  fetchTowerSnapshot,
  loadSampleTraffic,
  pauseSimulation,
  resetSimulation,
  startSimulation,
  stepSimulationTick,
  updateRunwayCount,
} from './api/atcClient';
import {FlightHistoryView} from './components/FlightHistoryView';
import {FlightRequestForm} from './components/FlightRequestForm';
import {QueueSection} from './components/QueueSection';
import {RunwayGrid} from './components/RunwayGrid';
import {TopBar, type AppView} from './components/TopBar';
import {TowerLogPanel} from './components/TowerLogPanel';
import {TowerLogView} from './components/TowerLogView';
import type {CreateFlightInput, TowerSnapshot} from './types/atc';

export default function App() {
  const [snapshot, setSnapshot] = useState<TowerSnapshot | null>(null);
  const [activeView, setActiveView] = useState<AppView>('operations');
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isTogglingSimulation, setIsTogglingSimulation] = useState(false);
  const [isStepping, setIsStepping] = useState(false);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mobileFormOpen, setMobileFormOpen] = useState(false);
  const [liveVersion, setLiveVersion] = useState(0);

  const applySnapshot = useCallback((next: TowerSnapshot) => {
    setSnapshot(next);
    setLiveVersion((v) => v + 1);
    setLoadError(null);
  }, []);

  useEffect(() => {
    let active = true;
    fetchTowerSnapshot()
      .then((data) => {
        if (active) {
          applySnapshot(data);
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to connect to control tower backend.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsInitialLoading(false);
        }
      });

    const source = new EventSource('/api/tower/stream');
    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data) as TowerSnapshot;
        if (active) {
          applySnapshot(parsed);
        }
      } catch {
        // Ignore malformed heartbeat frames
      }
    };

    return () => {
      active = false;
      source.close();
    };
  }, [applySnapshot]);

  const handleToggleSimulation = async () => {
    if (!snapshot) return;
    setActionError(null);
    setIsTogglingSimulation(true);
    try {
      const next = snapshot.config.isRunning
        ? await pauseSimulation()
        : await startSimulation();
      applySnapshot(next);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to toggle simulation.',
      );
    } finally {
      setIsTogglingSimulation(false);
    }
  };

  const handleStepTick = async () => {
    setActionError(null);
    setIsStepping(true);
    try {
      const next = await stepSimulationTick();
      applySnapshot(next);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to advance tick.',
      );
    } finally {
      setIsStepping(false);
    }
  };

  const handleSubmitFlight = async (input: CreateFlightInput) => {
    setActionError(null);
    const result = await createFlight(input);
    applySnapshot(result.snapshot);
    setMobileFormOpen(false);
  };

  const handleWithdrawFlight = async (id: number) => {
    setActionError(null);
    try {
      const next = await cancelFlight(id);
      applySnapshot(next);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to withdraw flight.',
      );
    }
  };

  const handleLoadSamples = async () => {
    setActionError(null);
    setIsLoadingSamples(true);
    try {
      const next = await loadSampleTraffic();
      applySnapshot(next);
      setMobileFormOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to load sample flights.',
      );
    } finally {
      setIsLoadingSamples(false);
    }
  };

  const handleChangeRunways = async (count: number) => {
    setActionError(null);
    try {
      const next = await updateRunwayCount(count);
      applySnapshot(next);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to update runway configuration.',
      );
    }
  };

  const handleReset = async () => {
    setActionError(null);
    try {
      const next = await resetSimulation();
      applySnapshot(next);
      setConfirmReset(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to reset tower state.',
      );
    }
  };

  const isRunning = snapshot?.config.isRunning ?? false;
  const totalEmpty =
    snapshot !== null &&
    snapshot.landingQueue.length === 0 &&
    snapshot.takeoffQueue.length === 0 &&
    snapshot.runways.every((r) => r.isFree);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        isRunning={isRunning}
        isTogglingSimulation={isTogglingSimulation}
        onToggleSimulation={handleToggleSimulation}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* Mobile view navigation */}
        <div
          role="tablist"
          aria-label="Mobile sections"
          className="mb-5 grid grid-cols-3 gap-1 rounded-lg bg-slate-200/70 p-1 md:hidden"
        >
          {(
            [
              {id: 'operations', label: 'Operations'},
              {id: 'history', label: 'History'},
              {id: 'log', label: 'Tower Log'},
            ] as const
          ).map((tab) => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveView(tab.id)}
                className={`min-h-[40px] rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {actionError && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="font-medium text-red-800 hover:underline whitespace-nowrap shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {isInitialLoading ? (
          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
            <div className="space-y-6">
              <div className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          </div>
        ) : loadError || !snapshot ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <h1 className="text-base font-semibold text-slate-900">
              Control Tower Unavailable
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {loadError ?? 'Unable to load tower state.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Retry Connection
            </button>
          </div>
        ) : activeView === 'history' ? (
          <FlightHistoryView liveVersion={liveVersion} />
        ) : activeView === 'log' ? (
          <TowerLogView liveVersion={liveVersion} />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)]">
            {/* Mobile collapsible flight form */}
            <div className="lg:hidden">
              <button
                type="button"
                aria-expanded={mobileFormOpen}
                onClick={() => setMobileFormOpen((open) => !open)}
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900"
              >
                <span>New Flight Request</span>
                {mobileFormOpen ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                )}
              </button>
              {mobileFormOpen && (
                <div className="mt-3">
                  <FlightRequestForm
                    onSubmitFlight={handleSubmitFlight}
                    onLoadSamples={handleLoadSamples}
                    isLoadingSamples={isLoadingSamples}
                  />
                </div>
              )}
            </div>

            {/* Desktop persistent sidebar form */}
            <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start">
              <FlightRequestForm
                onSubmitFlight={handleSubmitFlight}
                onLoadSamples={handleLoadSamples}
                isLoadingSamples={isLoadingSamples}
              />
            </aside>

            {/* Primary tower workspace */}
            <div className="min-w-0 space-y-6">
              {/* Summary KPI strip + simulation controls */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  <div className="p-4">
                    <div className="text-xs text-slate-500">Simulation</div>
                    <div className="mt-1 flex items-baseline justify-between gap-2">
                      <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                        T{String(snapshot.config.tickCount).padStart(2, '0')}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          isRunning ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {isRunning ? 'Running' : 'Paused'}
                      </span>
                    </div>
                  </div>

                  <div className="border-l border-slate-200 p-4 sm:border-l-0">
                    <div className="text-xs text-slate-500">Landed</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                      {snapshot.config.landedCount}
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="text-xs text-slate-500">Taken Off</div>
                    <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                      {snapshot.config.takenOffCount}
                    </div>
                  </div>

                  <div className="border-l border-slate-200 p-4 sm:border-l-0">
                    <div className="text-xs text-slate-500">Diverted</div>
                    <div
                      className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                        snapshot.config.diversionCount > 0
                          ? 'text-red-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {snapshot.config.diversionCount}
                    </div>
                  </div>
                </div>

                {/* Workspace toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isStepping || isRunning}
                      onClick={handleStepTick}
                      title={
                        isRunning
                          ? 'Pause simulation to step manually'
                          : 'Advance simulation by 1 tick'
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <StepForward className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Step Tick</span>
                    </button>

                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1">
                      <span className="text-xs text-slate-500 whitespace-nowrap">
                        Runways
                      </span>
                      <div
                        role="group"
                        aria-label="Active runway count"
                        className="flex items-center gap-0.5"
                      >
                        {[1, 2, 3, 4].map((count) => {
                          const selected =
                            snapshot.config.runwayCount === count;
                          return (
                            <button
                              key={count}
                              type="button"
                              onClick={() => handleChangeRunways(count)}
                              className={`min-h-[30px] min-w-[28px] rounded px-2 font-mono text-xs font-medium transition-colors tabular-nums ${
                                selected
                                  ? 'bg-slate-900 text-white'
                                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              {count}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {confirmReset ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleReset}
                          className="inline-flex min-h-[40px] items-center rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
                      >
                        <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>Reset Tower</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <RunwayGrid runways={snapshot.runways} />

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <QueueSection
                  title="Landing Queue"
                  subtitle="Lowest fuel first"
                  flights={snapshot.landingQueue}
                  emptyDescription="No inbound aircraft waiting for landing clearance."
                  onWithdrawFlight={handleWithdrawFlight}
                  onLoadSamples={handleLoadSamples}
                  showSampleAction={totalEmpty}
                />

                <QueueSection
                  title="Takeoff Queue"
                  subtitle="First come, first served"
                  flights={snapshot.takeoffQueue}
                  emptyDescription="No outbound aircraft waiting for departure clearance."
                  onWithdrawFlight={handleWithdrawFlight}
                />
              </div>

              <TowerLogPanel
                messages={snapshot.messages}
                onOpenFullLog={() => setActiveView('log')}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
