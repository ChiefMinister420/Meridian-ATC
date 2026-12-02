# Meridian ATC — Air Traffic Control Tower Simulation & Dispatch System

A full-stack Air Traffic Control (ATC) simulation and runway dispatch web application built with **React**, **TypeScript**, **Tailwind CSS**, **Express**, and **SQLite (`better-sqlite3`)**. Originally modeled on an object-oriented Java Swing desktop simulation, the system ports core aviation scheduling and priority-queue algorithms into a persistent, real-time web platform responsive across mobile, tablet, and desktop devices.

---

## Table of Contents

1. [Objective of the Project](#1-objective-of-the-project)
2. [Introduction](#2-introduction)
3. [Design Modules](#3-design-modules)
4. [Description of the Design Modules](#4-description-of-the-design-modules)
5. [Result](#5-result)
6. [New Learnings from the Project](#6-new-learnings-from-the-project)
7. [Future Enhancements](#7-future-enhancements)
8. [Conclusion](#8-conclusion)
9. [References](#9-references)

---

## 1. Objective of the Project

The primary objective of **Meridian ATC** is to design and implement a deterministic, fault-tolerant Air Traffic Control Tower simulation that models runway allocation, fuel-based landing prioritization, emergency escalation, flight diversion handling, and persistent operational logging.

Specifically, the project aims to:
- **Translate Object-Oriented Domain Modeling into a Full-Stack Architecture**: Preserve clean abstraction, inheritance, polymorphism, and custom exception handling (`Flight`, `PassengerFlight`, `CargoFlight`, `Runway`, `ControlTower`, and `InvalidFlightException`) within a TypeScript backend service.
- **Enforce Deterministic Runway Scheduling Rules**:
  - Prioritize **inbound landing requests** over **outbound takeoff requests**.
  - Order waiting landing aircraft by **lowest remaining fuel first** (`compareTo`), while maintaining **first-come, first-served (FIFO)** ordering for takeoffs.
  - Escalate flights with **5 minutes or less** of remaining fuel to `EMERGENCY` status.
  - Divert airborne flights whose fuel drops to **0 minutes** while waiting in the holding queue.
  - Enforce a fixed **3-tick runway occupation window** per clearance across **1 to 4 configurable runways**.
- **Provide Persistent State via a Relational Database**: Connect the Express backend to an ACID-compliant SQLite database (`better-sqlite3`) so active queues, runway states, simulation tick counts, flight archives, and tower communications survive server restarts and browser refreshes.
- **Deliver Real-Time, Responsive Operations**: Synchronize simulation ticks (every 2 seconds when running) via **Server-Sent Events (SSE)** to a minimalistic, accessible UI optimized for both 375px mobile viewports and 1440px desktop consoles.

---

## 2. Introduction

Modern airport control towers coordinate competing aircraft movements across limited physical infrastructure under strict fuel and safety constraints. Even small delays in landing clearance can push holding aircraft into critical fuel reserves, requiring immediate priority reordering and clear communication logs.

**Meridian ATC** simulates this operational workflow in an interactive browser-based console. The project evolved from a 7-class Java Swing prototype (`Flight`, `PassengerFlight`, `CargoFlight`, `Runway`, `ControlTower`, `InvalidFlightException`, and `ATCApp`) into a three-tier web application:

- **Presentation Layer (Frontend)**: A responsive single-page application built with React 19, TypeScript, and Tailwind CSS v4. It provides live runway telemetry, priority-sorted landing and takeoff queues, dispatch request entry, searchable flight history, and a filterable tower communications log.
- **Application Layer (Backend)**: An Express server (`server.ts`) managing REST API endpoints, input validation, an automated 2-second simulation loop, and real-time SSE broadcasting (`/api/tower/stream`).
- **Persistence Layer (Database)**: A SQLite database managed through `better-sqlite3` (`src/server/db.ts`) with WAL (Write-Ahead Logging) mode enabled and atomic transactions guaranteeing consistent state transitions across flights, runways, and audit messages.

### Tech Stack Summary

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Lucide React |
| **Backend** | Node.js (v22+), Express 4, Server-Sent Events (SSE) |
| **Database** | SQLite (`better-sqlite3`) with prepared statements & transactions |
| **Build & Tooling** | Vite, `tsx`, TypeScript (`tsc --noEmit`) |

---

## 3. Design Modules

The codebase is organized into modular, single-responsibility layers separating domain logic, database persistence, HTTP/SSE transport, and UI components:

```text
├── server.ts                         # Express entry point, REST APIs, SSE stream & simulation loop
├── index.html                        # HTML entry point & typography setup (Plus Jakarta Sans, JetBrains Mono)
├── src/
│   ├── types/
│   │   └── atc.ts                    # Shared TypeScript DTOs & domain contracts
│   ├── server/
│   │   ├── db.ts                     # SQLite initialization, schema DDL, indexes & WAL configuration
│   │   └── atc.ts                    # OOP domain classes & transactional ControlTower engine
│   ├── api/
│   │   └── atcClient.ts              # Typed frontend HTTP client for REST endpoints
│   ├── components/
│   │   ├── TopBar.tsx                # 3-zone sticky header (brand, view navigation, simulation toggle)
│   │   ├── FlightRequestForm.tsx     # New flight dispatch form, validation & sample data loader
│   │   ├── RunwayGrid.tsx            # Live runway occupancy cards & tick countdown progress bars
│   │   ├── QueueSection.tsx          # Responsive Landing & Takeoff queues (table + mobile stacked rows)
│   │   ├── TowerLogPanel.tsx         # Compact live communications feed on the Operations view
│   │   ├── TowerLogView.tsx          # Full searchable & severity-filterable communications log
│   │   └── FlightHistoryView.tsx     # Searchable SQLite archive of all active, completed & diverted flights
│   └── App.tsx                       # Root application state, SSE subscription & responsive layout orchestration
```

---

## 4. Description of the Design Modules

### 4.1 Database Persistence Module (`src/server/db.ts`)
Initializes and manages the local SQLite database (`data/atc.db`, configurable via `DB_PATH`). It enables `WAL` mode and foreign-key enforcement, and provisions four relational tables:
- **`tower_config`**: Singleton configuration and counters (`runway_count`, `tick_count`, `landed_count`, `taken_off_count`, `diversion_count`, `is_running`).
- **`runways`**: Tracks each physical runway (`id`), the currently assigned flight (`current_flight_id` referencing `flights.id`), and remaining clearance ticks (`ticks_left`).
- **`flights`**: Stores every passenger and cargo flight with initial/current fuel, passenger count or cargo weight, emergency flag, lifecycle status (`QUEUED`, `ON_RUNWAY`, `LANDED`, `TAKEN_OFF`, `DIVERTED`), and entry/completion tick timestamps.
- **`tower_messages`**: Persists chronological ATC events (`INFO`, `CLEARANCE`, `WARNING`, `EMERGENCY`, `COMPLETE`) indexed for fast filtering.

### 4.2 Domain Logic & Simulation Engine (`src/server/atc.ts`)
Implements the object-oriented aviation hierarchy and binds every state transition to atomic SQLite transactions:
- **`InvalidFlightException`**: Custom error class thrown for malformed flight numbers, blank airline names, non-positive fuel, negative manifest counts, duplicate active callsigns, or invalid runway reductions.
- **`Flight` (Abstract Base Class)**: Encapsulates common flight attributes (`flightNumber`, `airline`, `operation`, `fuel`, `emergency`), implements `burnFuel()`, and defines `compareTo(other)` to sort landing flights by lowest fuel first (with FIFO tie-breaking by database `id`).
- **`PassengerFlight` & `CargoFlight`**: Concrete subclasses extending `Flight` with `passengers` and `cargoWeight` (tonnes), providing polymorphic `getType()` and `getExtraInfo()` implementations.
- **`Runway`**: Encapsulates single-aircraft occupancy (`occupy(flight, 3)` and `tick()`), releasing the aircraft once `ticksLeft` reaches `0`.
- **`ControlTower`**: Coordinates `addFlight()`, `tick()`, `assignRunwaysInternal()`, `cancelQueuedFlight()`, `setRunwayCount()`, `loadSampleTraffic()`, `resetTower()`, and parameterized query methods (`queryFlights()`, `queryMessages()`).

### 4.3 Backend Server & Real-Time Transport (`server.ts`)
Exposes the Express REST API and manages the live 2-second simulation timer (`setInterval` when `isRunning` is enabled):
- `GET /api/tower` — Returns the full `TowerSnapshot` (config, runways, queues, recent messages, and history).
- `GET /api/tower/stream` — Server-Sent Events (SSE) stream pushing live snapshots on every tick or mutation.
- `GET /api/flights` & `GET /api/messages` — Parameterized query endpoints supporting status/severity filtering and search.
- `POST /api/flights` — Validates and dispatches a new `PassengerFlight` or `CargoFlight`.
- `DELETE /api/flights/:id` — Withdraws a queued flight prior to runway clearance.
- `POST /api/simulation/start | pause | tick | sample | reset` — Controls simulation execution, manual stepping, sample traffic loading, and full state reset.
- `PATCH /api/tower/config` — Dynamically adjusts active runway count (`1`–`4`), blocking removal of currently occupied runways.

### 4.4 Shared Types & API Client (`src/types/atc.ts`, `src/api/atcClient.ts`)
Provides strict compile-time TypeScript contracts shared across frontend and backend, ensuring consistent payload parsing and clean HTTP error propagation from `InvalidFlightException` responses into inline UI alerts.

### 4.5 Frontend User Interface (`src/App.tsx` & `src/components/*`)
- **`TopBar.tsx`**: Fixed single-row navigation header featuring the `Meridian ATC` wordmark, view switches (`Operations`, `Flight History`, `Tower Log`), and the primary `Start Simulation` / `Pause Simulation` control.
- **`FlightRequestForm.tsx`**: Sticky sidebar on desktop (`lg:`) and collapsible drawer on mobile (`< lg`), featuring segmented selectors for `Passenger`/`Cargo` and `Landing`/`Takeoff`, dynamic manifest labeling, inline validation errors, and a one-click `Load Sample Flights` trigger.
- **`RunwayGrid.tsx`**: Adaptive 1-to-4 column grid displaying free vs. occupied runways, active callsigns, operation icons, and visual clearance progress bars (`3 ticks` total).
- **`QueueSection.tsx`**: Displays the fuel-sorted **Landing Queue** and FIFO **Takeoff Queue** as high-density tables on desktop/tablet and stacked cards on narrow mobile viewports, with explicit text+icon emergency markers and one-click withdrawal.
- **`TowerLogPanel.tsx` & `TowerLogView.tsx`**: Real-time communications feed on the main dashboard plus a dedicated searchable/filterable archive tab.
- **`FlightHistoryView.tsx`**: Database-backed ledger displaying all active, landed, taken-off, and diverted flights with fuel consumption (`remaining / initial`) and tick lifecycle ranges.

---

## 5. Result

The completed application successfully unifies the simulation engine, backend API, relational database, and responsive UI into a cohesive operational system:

- **Verified Priority & Fuel Simulation**: Loading the standard test batch (`AI101` Passenger Landing 30m, `6E202` Passenger Landing 30m, `FX303` Cargo Landing 8m, and `UK404` Passenger Takeoff 30m) immediately assigns `AI101` and `6E202` to Runways 1 and 2. After 3 simulation ticks, both aircraft complete landing, and `FX303` (lowest fuel) automatically receives priority clearance ahead of `UK404` (takeoff), which takes the second free runway.
- **Emergency & Diversion Accuracy**: Flights whose remaining fuel drops to `<= 5` minutes are flagged `Emergency` with red visual+text indicators and logged in `tower_messages`; flights reaching `0` fuel in queue are automatically diverted and recorded as `DIVERTED`.
- **Full Database Persistence**: All queues, active runway assignments, tick counters, completed flights, and tower logs persist in SQLite across browser refreshes and server restarts.
- **Cross-Device Responsiveness**: Tested across desktop (`1440px`), tablet, and mobile (`375px`) layouts with zero horizontal overflow, 44px+ touch targets, and tabular numeric alignment.

---

## 6. New Learnings from the Project

1. **Bridging Pure OOP Models with Relational Persistence**: Adapting in-memory Java classes (`ArrayList<Flight>` and `Runway[]`) to a stateless-safe web backend required synchronizing object methods (`tick()`, `assignRunways()`, `burnFuel()`) with atomic SQLite transactions so in-memory state and database state never diverge.
2. **Real-Time Simulation Synchronization via SSE**: Replacing a client-side Swing `Timer` with a server-authoritative `setInterval` loop paired with Server-Sent Events (`EventSource`) ensures consistent simulation timing across multiple connected clients without polling overhead.
3. **Defensive Validation & SQL Safety**: Porting `InvalidFlightException` across an HTTP boundary reinforced strict server-side type checking, boundary enforcement (`fuel` 1–1440, `runways` 1–4), and parameterized prepared statements to eliminate injection risks.
4. **Responsive Data-Dense UI Design**: Designing aviation queues and logs for both desktop tables and narrow mobile screens highlighted the importance of tabular numerals (`tabular-nums`), stacked mobile row layouts, and avoiding color-only status indicators.

---

## 7. Future Enhancements

- **Weather & Wind-Direction Runway Rules**: Add simulated crosswind/visibility states that temporarily close specific runways or extend clearance durations beyond 3 ticks.
- **Additional Aircraft Subclasses**: Extend the `Flight` hierarchy with `PrivateJet` or `MedicalEvacuationFlight` classes carrying distinct priority overrides.
- **Multi-Airport Diversion Routing**: Model nearby diversion airfields with capacity limits and calculate alternate airport selection when a flight runs out of holding fuel.
- **Role-Based Controller Authentication**: Add controller login and shift handoff auditing so multiple ATC operators can authenticate and sign clearances.
- **Automated CSV / JSON Export**: Allow operators to download filtered `Flight History` and `Tower Communications Log` reports for post-shift review.

---

## 8. Conclusion

**Meridian ATC** demonstrates how classical object-oriented software design principles—encapsulation, inheritance, polymorphism, and custom exception handling—can be cleanly evolved into a modern, database-backed full-stack web application. By combining a transactional SQLite persistence layer, a server-driven simulation loop with SSE streaming, and a disciplined, responsive React interface, the system provides a reliable, intuitive, and extensible platform for studying and simulating airport runway traffic control.

---

## 9. References

1. **React Documentation** — Component architecture, hooks, and rendering patterns: https://react.dev/
2. **Express.js Guide** — Routing, middleware, and REST API design: https://expressjs.com/
3. **better-sqlite3 Documentation** — Synchronous SQLite3 bindings, prepared statements, and transactions in Node.js: https://github.com/WiseLibs/better-sqlite3
4. **MDN Web Docs — Server-Sent Events (`EventSource`)** — Real-time server-to-client event streaming: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events
5. **Tailwind CSS v4 Documentation** — Utility-first responsive layout and `@theme` typography configuration: https://tailwindcss.com/docs
6. **TypeScript Handbook** — Abstract classes, interfaces, and strict type checking: https://www.typescriptlang.org/docs/

---

## Running Locally

### Prerequisites
- **Node.js 22+** and **npm**

### Setup & Start

```bash
# Install dependencies
npm install

# Run in development mode (Express + Vite middleware + SQLite on port 3000)
npm run dev

# Type-check and build for production
npm run lint
npm run build

# Run in production mode
NODE_ENV=production npm start
```

### Environment Variables
Optional configuration variables are documented in `.env.example`:
- `DB_PATH` — Path to the SQLite database file (defaults to `./data/atc.db`).
