import type {
  CreateFlightInput,
  FlightDTO,
  FlightOperation,
  FlightStatus,
  FlightType,
  MessageSeverity,
  RunwayDTO,
  TowerConfigDTO,
  TowerMessageDTO,
  TowerSnapshot,
} from '../types/atc.ts';
import {db} from './db.ts';

export const RUNWAY_TIME = 3;
export const LOW_FUEL_LIMIT = 5;

export class InvalidFlightException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidFlightException';
  }
}

export abstract class Flight {
  id: number;
  flightNumber: string;
  airline: string;
  operation: FlightOperation;
  initialFuel: number;
  fuel: number;
  emergency: boolean;
  status: FlightStatus;
  runwayId: number | null;
  queuedAtTick: number;
  completedAtTick: number | null;
  createdAt: string;
  updatedAt: string;

  constructor(params: {
    id?: number;
    flightNumber: string;
    airline: string;
    operation: FlightOperation;
    initialFuel?: number;
    fuel: number;
    emergency?: boolean;
    status?: FlightStatus;
    runwayId?: number | null;
    queuedAtTick?: number;
    completedAtTick?: number | null;
    createdAt?: string;
    updatedAt?: string;
  }) {
    const now = new Date().toISOString();
    this.id = params.id ?? 0;
    this.flightNumber = params.flightNumber;
    this.airline = params.airline;
    this.operation = params.operation;
    this.initialFuel = params.initialFuel ?? params.fuel;
    this.fuel = params.fuel;
    this.emergency = params.emergency ?? false;
    this.status = params.status ?? 'QUEUED';
    this.runwayId = params.runwayId ?? null;
    this.queuedAtTick = params.queuedAtTick ?? 0;
    this.completedAtTick = params.completedAtTick ?? null;
    this.createdAt = params.createdAt ?? now;
    this.updatedAt = params.updatedAt ?? now;
  }

  abstract getType(): FlightType;
  abstract getExtraInfo(): string;

  burnFuel(): void {
    if (this.fuel > 0) {
      this.fuel -= 1;
    }
  }

  compareTo(other: Flight): number {
    if (this.fuel !== other.fuel) {
      return this.fuel - other.fuel;
    }
    return this.id - other.id;
  }

  toString(): string {
    return `${this.flightNumber} (${this.airline})`;
  }

  toDTO(): FlightDTO {
    return {
      id: this.id,
      flightNumber: this.flightNumber,
      airline: this.airline,
      flightType: this.getType(),
      operation: this.operation,
      initialFuel: this.initialFuel,
      fuel: this.fuel,
      passengers: this instanceof PassengerFlight ? this.passengers : null,
      cargoWeight: this instanceof CargoFlight ? this.cargoWeight : null,
      extraInfo: this.getExtraInfo(),
      emergency: this.emergency,
      status: this.status,
      runwayId: this.runwayId,
      queuedAtTick: this.queuedAtTick,
      completedAtTick: this.completedAtTick,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

export class PassengerFlight extends Flight {
  passengers: number;

  constructor(
    params: ConstructorParameters<typeof Flight>[0] & {passengers: number},
  ) {
    super(params);
    this.passengers = params.passengers;
  }

  getType(): FlightType {
    return 'Passenger';
  }

  getExtraInfo(): string {
    return `${this.passengers} passengers`;
  }
}

export class CargoFlight extends Flight {
  cargoWeight: number;

  constructor(
    params: ConstructorParameters<typeof Flight>[0] & {cargoWeight: number},
  ) {
    super(params);
    this.cargoWeight = params.cargoWeight;
  }

  getType(): FlightType {
    return 'Cargo';
  }

  getExtraInfo(): string {
    return `${this.cargoWeight} tonnes`;
  }
}

export class Runway {
  id: number;
  currentFlight: Flight | null;
  ticksLeft: number;

  constructor(id: number, currentFlight: Flight | null = null, ticksLeft = 0) {
    this.id = id;
    this.currentFlight = currentFlight;
    this.ticksLeft = ticksLeft;
  }

  isFree(): boolean {
    return this.currentFlight === null;
  }

  occupy(flight: Flight, time: number): void {
    this.currentFlight = flight;
    this.ticksLeft = time;
    flight.status = 'ON_RUNWAY';
    flight.runwayId = this.id;
  }

  tick(): Flight | null {
    if (this.currentFlight === null) {
      return null;
    }
    this.ticksLeft -= 1;
    if (this.ticksLeft <= 0) {
      const done = this.currentFlight;
      this.currentFlight = null;
      this.ticksLeft = 0;
      done.runwayId = null;
      return done;
    }
    return null;
  }

  toDTO(): RunwayDTO {
    return {
      id: this.id,
      ticksLeft: this.ticksLeft,
      totalTicks: RUNWAY_TIME,
      isFree: this.isFree(),
      currentFlight: this.currentFlight ? this.currentFlight.toDTO() : null,
    };
  }
}

interface FlightRow {
  id: number;
  flight_number: string;
  airline: string;
  flight_type: FlightType;
  operation: FlightOperation;
  initial_fuel: number;
  fuel: number;
  passengers: number | null;
  cargo_weight: number | null;
  emergency: number;
  status: FlightStatus;
  runway_id: number | null;
  queued_at_tick: number;
  completed_at_tick: number | null;
  created_at: string;
  updated_at: string;
}

interface RunwayRow {
  id: number;
  current_flight_id: number | null;
  ticks_left: number;
}

interface ConfigRow {
  id: number;
  runway_count: number;
  tick_count: number;
  landed_count: number;
  taken_off_count: number;
  diversion_count: number;
  is_running: number;
  updated_at: string;
}

interface MessageRow {
  id: number;
  tick: number;
  severity: MessageSeverity;
  flight_number: string | null;
  message: string;
  created_at: string;
}

function hydrateFlight(row: FlightRow): Flight {
  const base = {
    id: row.id,
    flightNumber: row.flight_number,
    airline: row.airline,
    operation: row.operation,
    initialFuel: row.initial_fuel,
    fuel: row.fuel,
    emergency: row.emergency === 1,
    status: row.status,
    runwayId: row.runway_id,
    queuedAtTick: row.queued_at_tick,
    completedAtTick: row.completed_at_tick,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (row.flight_type === 'Passenger') {
    return new PassengerFlight({...base, passengers: row.passengers ?? 0});
  }
  return new CargoFlight({...base, cargoWeight: row.cargo_weight ?? 0});
}

function mapMessageRow(row: MessageRow): TowerMessageDTO {
  return {
    id: row.id,
    tick: row.tick,
    severity: row.severity,
    flightNumber: row.flight_number,
    message: row.message,
    createdAt: row.created_at,
  };
}

export class ControlTower {
  private logMessage(
    tick: number,
    severity: MessageSeverity,
    flightNumber: string | null,
    message: string,
  ): void {
    db.prepare(
      `INSERT INTO tower_messages (tick, severity, flight_number, message, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(tick, severity, flightNumber, message, new Date().toISOString());
  }

  private getConfigRow(): ConfigRow {
    const row = db
      .prepare('SELECT * FROM tower_config WHERE id = 1')
      .get() as ConfigRow | undefined;
    if (!row) {
      throw new Error('Tower configuration missing from database.');
    }
    return row;
  }

  private loadRunways(): Runway[] {
    const rows = db
      .prepare('SELECT * FROM runways ORDER BY id ASC')
      .all() as RunwayRow[];
    const getFlightStmt = db.prepare('SELECT * FROM flights WHERE id = ?');
    return rows.map((row) => {
      let currentFlight: Flight | null = null;
      if (row.current_flight_id !== null) {
        const flightRow = getFlightStmt.get(row.current_flight_id) as
          | FlightRow
          | undefined;
        if (flightRow) {
          currentFlight = hydrateFlight(flightRow);
        }
      }
      return new Runway(row.id, currentFlight, row.ticks_left);
    });
  }

  private loadQueuedFlights(operation: FlightOperation): Flight[] {
    const rows = db
      .prepare(
        `SELECT * FROM flights
         WHERE status = 'QUEUED' AND operation = ?
         ORDER BY id ASC`,
      )
      .all(operation) as FlightRow[];
    const flights = rows.map(hydrateFlight);
    if (operation === 'LANDING') {
      flights.sort((a, b) => a.compareTo(b));
    }
    return flights;
  }

  private assignRunwaysInternal(currentTick: number): void {
    const runways = this.loadRunways();
    const landingQueue = this.loadQueuedFlights('LANDING');
    const takeoffQueue = this.loadQueuedFlights('TAKEOFF');
    const now = new Date().toISOString();

    const updateRunway = db.prepare(
      'UPDATE runways SET current_flight_id = ?, ticks_left = ? WHERE id = ?',
    );
    const updateFlight = db.prepare(
      `UPDATE flights
       SET status = 'ON_RUNWAY', runway_id = ?, updated_at = ?
       WHERE id = ?`,
    );

    for (const runway of runways) {
      if (!runway.isFree()) {
        continue;
      }
      if (landingQueue.length > 0) {
        const nextFlight = landingQueue.shift()!;
        runway.occupy(nextFlight, RUNWAY_TIME);
        updateRunway.run(nextFlight.id, RUNWAY_TIME, runway.id);
        updateFlight.run(runway.id, now, nextFlight.id);
        this.logMessage(
          currentTick,
          'CLEARANCE',
          nextFlight.flightNumber,
          `${nextFlight.toString()} cleared to LAND on Runway ${runway.id}.`,
        );
      } else if (takeoffQueue.length > 0) {
        const nextFlight = takeoffQueue.shift()!;
        runway.occupy(nextFlight, RUNWAY_TIME);
        updateRunway.run(nextFlight.id, RUNWAY_TIME, runway.id);
        updateFlight.run(runway.id, now, nextFlight.id);
        this.logMessage(
          currentTick,
          'CLEARANCE',
          nextFlight.flightNumber,
          `${nextFlight.toString()} cleared for TAKEOFF on Runway ${runway.id}.`,
        );
      }
    }
  }

  addFlight(input: CreateFlightInput): FlightDTO {
    const flightNumber = String(input.flightNumber ?? '')
      .trim()
      .toUpperCase();
    const airline = String(input.airline ?? '').trim();
    const flightType = input.flightType;
    const operation = input.operation;
    const fuel = Number(input.fuel);
    const details = Number(input.details);

    if (!flightNumber || flightNumber.length < 2 || flightNumber.length > 12) {
      throw new InvalidFlightException(
        'Flight number must be 2 to 12 characters (e.g. AI101).',
      );
    }
    if (!/^[A-Z0-9-]+$/.test(flightNumber)) {
      throw new InvalidFlightException(
        'Flight number can only contain letters, numbers, and hyphens.',
      );
    }
    if (!airline || airline.length > 60) {
      throw new InvalidFlightException(
        'Airline cannot be empty and must be 60 characters or fewer.',
      );
    }
    if (flightType !== 'Passenger' && flightType !== 'Cargo') {
      throw new InvalidFlightException(
        'Flight type must be Passenger or Cargo.',
      );
    }
    if (operation !== 'LANDING' && operation !== 'TAKEOFF') {
      throw new InvalidFlightException(
        'Operation must be LANDING or TAKEOFF.',
      );
    }
    if (!Number.isInteger(fuel) || fuel <= 0 || fuel > 1440) {
      throw new InvalidFlightException(
        'Fuel must be a whole number between 1 and 1440 minutes.',
      );
    }
    if (!Number.isInteger(details) || details < 0 || details > 2000) {
      throw new InvalidFlightException(
        flightType === 'Passenger'
          ? 'Passenger count must be a non-negative whole number (0–2000).'
          : 'Cargo weight must be a non-negative whole number (0–2000 tonnes).',
      );
    }

    const txn = db.transaction(() => {
      const existing = db
        .prepare(
          `SELECT id FROM flights
           WHERE UPPER(flight_number) = UPPER(?)
             AND status IN ('QUEUED', 'ON_RUNWAY')`,
        )
        .get(flightNumber) as {id: number} | undefined;

      if (existing) {
        throw new InvalidFlightException(
          `Flight ${flightNumber} is already active in queues or on a runway.`,
        );
      }

      const config = this.getConfigRow();
      const now = new Date().toISOString();
      const isEmergency =
        operation === 'LANDING' && fuel <= LOW_FUEL_LIMIT ? 1 : 0;

      const result = db
        .prepare(
          `INSERT INTO flights (
            flight_number, airline, flight_type, operation,
            initial_fuel, fuel, passengers, cargo_weight,
            emergency, status, runway_id, queued_at_tick, completed_at_tick,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'QUEUED', NULL, ?, NULL, ?, ?)`,
        )
        .run(
          flightNumber,
          airline,
          flightType,
          operation,
          fuel,
          fuel,
          flightType === 'Passenger' ? details : null,
          flightType === 'Cargo' ? details : null,
          isEmergency,
          config.tick_count,
          now,
          now,
        );

      const insertedId = Number(result.lastInsertRowid);
      const flightLabel = `${flightNumber} (${airline})`;

      this.logMessage(
        config.tick_count,
        'INFO',
        flightNumber,
        `${flightLabel} requests ${operation}.`,
      );

      if (isEmergency === 1) {
        this.logMessage(
          config.tick_count,
          'EMERGENCY',
          flightNumber,
          `EMERGENCY: ${flightLabel} entered airspace with critical fuel (${fuel} min)!`,
        );
      }

      this.assignRunwaysInternal(config.tick_count);

      const savedRow = db
        .prepare('SELECT * FROM flights WHERE id = ?')
        .get(insertedId) as FlightRow;
      return hydrateFlight(savedRow).toDTO();
    });

    return txn();
  }

  tick(): TowerSnapshot {
    const txn = db.transaction(() => {
      const config = this.getConfigRow();
      const nextTick = config.tick_count + 1;
      const now = new Date().toISOString();

      let landedDelta = 0;
      let takenOffDelta = 0;
      let diversionDelta = 0;

      // 1. Runways work; free the ones that are done
      const runways = this.loadRunways();
      const updateRunway = db.prepare(
        'UPDATE runways SET current_flight_id = ?, ticks_left = ? WHERE id = ?',
      );
      const completeFlight = db.prepare(
        `UPDATE flights
         SET status = ?, runway_id = NULL, completed_at_tick = ?, updated_at = ?
         WHERE id = ?`,
      );

      for (const runway of runways) {
        const done = runway.tick();
        if (runway.currentFlight === null) {
          updateRunway.run(null, 0, runway.id);
        } else {
          updateRunway.run(runway.currentFlight.id, runway.ticksLeft, runway.id);
        }

        if (done !== null) {
          if (done.operation === 'LANDING') {
            landedDelta += 1;
            completeFlight.run('LANDED', nextTick, now, done.id);
            this.logMessage(
              nextTick,
              'COMPLETE',
              done.flightNumber,
              `${done.toString()} has LANDED. Runway ${runway.id} is free.`,
            );
          } else {
            takenOffDelta += 1;
            completeFlight.run('TAKEN_OFF', nextTick, now, done.id);
            this.logMessage(
              nextTick,
              'COMPLETE',
              done.flightNumber,
              `${done.toString()} has TAKEN OFF. Runway ${runway.id} is free.`,
            );
          }
        }
      }

      // 2. Planes waiting in the air burn fuel
      const waitingLanding = this.loadQueuedFlights('LANDING');
      const updateFuel = db.prepare(
        'UPDATE flights SET fuel = ?, emergency = ?, updated_at = ? WHERE id = ?',
      );
      const divertFlight = db.prepare(
        `UPDATE flights
         SET fuel = 0, status = 'DIVERTED', completed_at_tick = ?, updated_at = ?
         WHERE id = ?`,
      );

      for (const flight of waitingLanding) {
        flight.burnFuel();
        if (flight.fuel === 0) {
          diversionDelta += 1;
          divertFlight.run(nextTick, now, flight.id);
          this.logMessage(
            nextTick,
            'WARNING',
            flight.flightNumber,
            `${flight.toString()} ran out of waiting time and was DIVERTED to another airport.`,
          );
        } else if (flight.fuel <= LOW_FUEL_LIMIT && !flight.emergency) {
          flight.emergency = true;
          updateFuel.run(flight.fuel, 1, now, flight.id);
          this.logMessage(
            nextTick,
            'EMERGENCY',
            flight.flightNumber,
            `EMERGENCY: ${flight.toString()} is low on fuel (${flight.fuel} min left)!`,
          );
        } else {
          updateFuel.run(
            flight.fuel,
            flight.emergency ? 1 : 0,
            now,
            flight.id,
          );
        }
      }

      db.prepare(
        `UPDATE tower_config
         SET tick_count = ?,
             landed_count = landed_count + ?,
             taken_off_count = taken_off_count + ?,
             diversion_count = diversion_count + ?,
             updated_at = ?
         WHERE id = 1`,
      ).run(nextTick, landedDelta, takenOffDelta, diversionDelta, now);

      // 3. Give free runways to waiting flights
      this.assignRunwaysInternal(nextTick);
    });

    txn();
    return this.getSnapshot();
  }

  cancelQueuedFlight(flightId: number): TowerSnapshot {
    const txn = db.transaction(() => {
      const row = db
        .prepare('SELECT * FROM flights WHERE id = ?')
        .get(flightId) as FlightRow | undefined;
      if (!row) {
        throw new InvalidFlightException('Flight not found.');
      }
      if (row.status !== 'QUEUED') {
        throw new InvalidFlightException(
          'Only queued flights can be removed before runway clearance.',
        );
      }
      const config = this.getConfigRow();
      db.prepare('DELETE FROM flights WHERE id = ?').run(flightId);
      this.logMessage(
        config.tick_count,
        'INFO',
        row.flight_number,
        `${row.flight_number} (${row.airline}) flight request withdrawn from queue.`,
      );
    });
    txn();
    return this.getSnapshot();
  }

  setRunning(isRunning: boolean): TowerSnapshot {
    const now = new Date().toISOString();
    db.prepare(
      'UPDATE tower_config SET is_running = ?, updated_at = ? WHERE id = 1',
    ).run(isRunning ? 1 : 0, now);
    return this.getSnapshot();
  }

  setRunwayCount(runwayCount: number): TowerSnapshot {
    if (!Number.isInteger(runwayCount) || runwayCount < 1 || runwayCount > 4) {
      throw new InvalidFlightException(
        'Runway count must be between 1 and 4.',
      );
    }

    const txn = db.transaction(() => {
      const config = this.getConfigRow();
      const occupiedAbove = db
        .prepare(
          'SELECT id FROM runways WHERE id > ? AND current_flight_id IS NOT NULL',
        )
        .all(runwayCount) as {id: number}[];

      if (occupiedAbove.length > 0) {
        throw new InvalidFlightException(
          `Cannot reduce runways to ${runwayCount} while Runway ${occupiedAbove[0].id} is occupied.`,
        );
      }

      db.prepare('DELETE FROM runways WHERE id > ?').run(runwayCount);
      const insertRunway = db.prepare(
        'INSERT OR IGNORE INTO runways (id, current_flight_id, ticks_left) VALUES (?, NULL, 0)',
      );
      for (let i = 1; i <= runwayCount; i++) {
        insertRunway.run(i);
      }

      const now = new Date().toISOString();
      db.prepare(
        'UPDATE tower_config SET runway_count = ?, updated_at = ? WHERE id = 1',
      ).run(runwayCount, now);

      if (runwayCount !== config.runway_count) {
        this.logMessage(
          config.tick_count,
          'INFO',
          null,
          `Active runway configuration updated to ${runwayCount} ${runwayCount === 1 ? 'runway' : 'runways'}.`,
        );
      }

      this.assignRunwaysInternal(config.tick_count);
    });

    txn();
    return this.getSnapshot();
  }

  loadSampleTraffic(): TowerSnapshot {
    const samples: CreateFlightInput[] = [
      {
        flightNumber: 'AI101',
        airline: 'Air India',
        flightType: 'Passenger',
        operation: 'LANDING',
        fuel: 30,
        details: 150,
      },
      {
        flightNumber: '6E202',
        airline: 'IndiGo',
        flightType: 'Passenger',
        operation: 'LANDING',
        fuel: 30,
        details: 180,
      },
      {
        flightNumber: 'FX303',
        airline: 'FedEx',
        flightType: 'Cargo',
        operation: 'LANDING',
        fuel: 8,
        details: 20,
      },
      {
        flightNumber: 'UK404',
        airline: 'Vistara',
        flightType: 'Passenger',
        operation: 'TAKEOFF',
        fuel: 30,
        details: 120,
      },
    ];

    let added = 0;
    for (const sample of samples) {
      const active = db
        .prepare(
          `SELECT id FROM flights
           WHERE UPPER(flight_number) = UPPER(?)
             AND status IN ('QUEUED', 'ON_RUNWAY')`,
        )
        .get(sample.flightNumber) as {id: number} | undefined;
      if (!active) {
        this.addFlight(sample);
        added += 1;
      }
    }

    if (added === 0) {
      throw new InvalidFlightException(
        'All sample flights (AI101, 6E202, FX303, UK404) are already active.',
      );
    }

    return this.getSnapshot();
  }

  resetTower(): TowerSnapshot {
    const txn = db.transaction(() => {
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE runways SET current_flight_id = NULL, ticks_left = 0',
      ).run();
      db.prepare('DELETE FROM flights').run();
      db.prepare('DELETE FROM tower_messages').run();
      db.prepare(
        `UPDATE tower_config
         SET tick_count = 0,
             landed_count = 0,
             taken_off_count = 0,
             diversion_count = 0,
             is_running = 0,
             updated_at = ?
         WHERE id = 1`,
      ).run(now);
      this.logMessage(0, 'INFO', null, 'Tower state reset. Runways clear.');
    });

    txn();
    return this.getSnapshot();
  }

  getConfig(): TowerConfigDTO {
    const row = this.getConfigRow();
    return {
      runwayCount: row.runway_count,
      tickCount: row.tick_count,
      landedCount: row.landed_count,
      takenOffCount: row.taken_off_count,
      diversionCount: row.diversion_count,
      isRunning: row.is_running === 1,
      runwayTimeTicks: RUNWAY_TIME,
      lowFuelLimit: LOW_FUEL_LIMIT,
      updatedAt: row.updated_at,
    };
  }

  getSnapshot(): TowerSnapshot {
    const config = this.getConfig();
    const runways = this.loadRunways().map((r) => r.toDTO());
    const landingQueue = this.loadQueuedFlights('LANDING').map((f) =>
      f.toDTO(),
    );
    const takeoffQueue = this.loadQueuedFlights('TAKEOFF').map((f) =>
      f.toDTO(),
    );

    const messageRows = db
      .prepare('SELECT * FROM tower_messages ORDER BY id DESC LIMIT 100')
      .all() as MessageRow[];
    const messages = messageRows.map(mapMessageRow);

    const historyRows = db
      .prepare(
        `SELECT * FROM flights
         WHERE status IN ('LANDED', 'TAKEN_OFF', 'DIVERTED')
         ORDER BY id DESC LIMIT 50`,
      )
      .all() as FlightRow[];
    const recentHistory = historyRows.map((r) => hydrateFlight(r).toDTO());

    return {
      config,
      runways,
      landingQueue,
      takeoffQueue,
      messages,
      recentHistory,
    };
  }

  queryFlights(params: {
    status?: string;
    query?: string;
    limit?: number;
  }): FlightDTO[] {
    const clauses: string[] = [];
    const values: Array<string | number> = [];

    if (
      params.status &&
      ['QUEUED', 'ON_RUNWAY', 'LANDED', 'TAKEN_OFF', 'DIVERTED'].includes(
        params.status,
      )
    ) {
      clauses.push('status = ?');
      values.push(params.status);
    }

    if (params.query && params.query.trim().length > 0) {
      const pattern = `%${params.query.trim()}%`;
      clauses.push('(UPPER(flight_number) LIKE UPPER(?) OR UPPER(airline) LIKE UPPER(?))');
      values.push(pattern, pattern);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limit = Math.min(Math.max(params.limit ?? 100, 1), 500);
    values.push(limit);

    const rows = db
      .prepare(`SELECT * FROM flights ${where} ORDER BY id DESC LIMIT ?`)
      .all(...values) as FlightRow[];
    return rows.map((r) => hydrateFlight(r).toDTO());
  }

  queryMessages(params: {
    severity?: string;
    query?: string;
    limit?: number;
  }): TowerMessageDTO[] {
    const clauses: string[] = [];
    const values: Array<string | number> = [];

    if (
      params.severity &&
      ['INFO', 'CLEARANCE', 'WARNING', 'EMERGENCY', 'COMPLETE'].includes(
        params.severity,
      )
    ) {
      clauses.push('severity = ?');
      values.push(params.severity);
    }

    if (params.query && params.query.trim().length > 0) {
      const pattern = `%${params.query.trim()}%`;
      clauses.push('(UPPER(message) LIKE UPPER(?) OR UPPER(COALESCE(flight_number, \'\')) LIKE UPPER(?))');
      values.push(pattern, pattern);
    }

    const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limit = Math.min(Math.max(params.limit ?? 200, 1), 500);
    values.push(limit);

    const rows = db
      .prepare(`SELECT * FROM tower_messages ${where} ORDER BY id DESC LIMIT ?`)
      .all(...values) as MessageRow[];
    return rows.map(mapMessageRow);
  }
}

export const controlTower = new ControlTower();
