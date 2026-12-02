import type {
  CreateFlightInput,
  FlightDTO,
  TowerMessageDTO,
  TowerSnapshot,
} from '../types/atc';

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchTowerSnapshot(): Promise<TowerSnapshot> {
  const res = await fetch('/api/tower');
  return handleResponse<TowerSnapshot>(res);
}

export async function createFlight(
  input: CreateFlightInput,
): Promise<{flight: FlightDTO; snapshot: TowerSnapshot}> {
  const res = await fetch('/api/flights', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(input),
  });
  return handleResponse<{flight: FlightDTO; snapshot: TowerSnapshot}>(res);
}

export async function cancelFlight(id: number): Promise<TowerSnapshot> {
  const res = await fetch(`/api/flights/${id}`, {method: 'DELETE'});
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function startSimulation(): Promise<TowerSnapshot> {
  const res = await fetch('/api/simulation/start', {method: 'POST'});
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function pauseSimulation(): Promise<TowerSnapshot> {
  const res = await fetch('/api/simulation/pause', {method: 'POST'});
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function stepSimulationTick(): Promise<TowerSnapshot> {
  const res = await fetch('/api/simulation/tick', {method: 'POST'});
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function loadSampleTraffic(): Promise<TowerSnapshot> {
  const res = await fetch('/api/simulation/sample', {method: 'POST'});
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function resetSimulation(): Promise<TowerSnapshot> {
  const res = await fetch('/api/simulation/reset', {method: 'POST'});
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function updateRunwayCount(
  runwayCount: number,
): Promise<TowerSnapshot> {
  const res = await fetch('/api/tower/config', {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({runwayCount}),
  });
  const data = await handleResponse<{snapshot: TowerSnapshot}>(res);
  return data.snapshot;
}

export async function fetchFlightHistory(params: {
  status?: string;
  query?: string;
}): Promise<FlightDTO[]> {
  const sp = new URLSearchParams();
  if (params.status && params.status !== 'ALL') {
    sp.set('status', params.status);
  }
  if (params.query && params.query.trim()) {
    sp.set('q', params.query.trim());
  }
  const qs = sp.toString();
  const res = await fetch(`/api/flights${qs ? `?${qs}` : ''}`);
  const data = await handleResponse<{flights: FlightDTO[]}>(res);
  return data.flights;
}

export async function fetchTowerMessages(params: {
  severity?: string;
  query?: string;
}): Promise<TowerMessageDTO[]> {
  const sp = new URLSearchParams();
  if (params.severity && params.severity !== 'ALL') {
    sp.set('severity', params.severity);
  }
  if (params.query && params.query.trim()) {
    sp.set('q', params.query.trim());
  }
  const qs = sp.toString();
  const res = await fetch(`/api/messages${qs ? `?${qs}` : ''}`);
  const data = await handleResponse<{messages: TowerMessageDTO[]}>(res);
  return data.messages;
}
