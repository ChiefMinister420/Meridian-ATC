export type FlightOperation = 'LANDING' | 'TAKEOFF';

export type FlightType = 'Passenger' | 'Cargo';

export type FlightStatus =
  | 'QUEUED'
  | 'ON_RUNWAY'
  | 'LANDED'
  | 'TAKEN_OFF'
  | 'DIVERTED';

export type MessageSeverity =
  | 'INFO'
  | 'CLEARANCE'
  | 'WARNING'
  | 'EMERGENCY'
  | 'COMPLETE';

export interface FlightDTO {
  id: number;
  flightNumber: string;
  airline: string;
  flightType: FlightType;
  operation: FlightOperation;
  initialFuel: number;
  fuel: number;
  passengers: number | null;
  cargoWeight: number | null;
  extraInfo: string;
  emergency: boolean;
  status: FlightStatus;
  runwayId: number | null;
  queuedAtTick: number;
  completedAtTick: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface RunwayDTO {
  id: number;
  ticksLeft: number;
  totalTicks: number;
  isFree: boolean;
  currentFlight: FlightDTO | null;
}

export interface TowerMessageDTO {
  id: number;
  tick: number;
  severity: MessageSeverity;
  flightNumber: string | null;
  message: string;
  createdAt: string;
}

export interface TowerConfigDTO {
  runwayCount: number;
  tickCount: number;
  landedCount: number;
  takenOffCount: number;
  diversionCount: number;
  isRunning: boolean;
  runwayTimeTicks: number;
  lowFuelLimit: number;
  updatedAt: string;
}

export interface TowerSnapshot {
  config: TowerConfigDTO;
  runways: RunwayDTO[];
  landingQueue: FlightDTO[];
  takeoffQueue: FlightDTO[];
  messages: TowerMessageDTO[];
  recentHistory: FlightDTO[];
}

export interface CreateFlightInput {
  flightNumber: string;
  airline: string;
  flightType: FlightType;
  operation: FlightOperation;
  fuel: number;
  details: number;
}
