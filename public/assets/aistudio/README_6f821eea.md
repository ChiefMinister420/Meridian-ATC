# Air Traffic Control System (Java Swing)

A simple desktop application that simulates an airport control tower.
Flights ask for **landing** or **takeoff**, and the tower decides which
flight gets which runway. Made for 2nd-year CSE using only basic Java and OOP.

---

## 1. What the project does

- You enter a flight (number, airline, type, landing/takeoff, fuel, details).
- The flight joins the **Landing Queue** or **Takeoff Queue**.
- The airport has **2 runways**. One runway handles one flight at a time.
- Rules followed by the tower:
  1. **Landing has priority** over takeoff.
  2. Among landing flights, the one with the **least fuel lands first**.
  3. Takeoff flights go **first come, first served**.
  4. If fuel drops to 5 or below, the flight is marked **EMERGENCY**.
  5. If fuel reaches 0 while waiting, the flight is **diverted** to another airport.
- A simulation timer moves time forward every 2 seconds (one "tick").
  Each flight uses a runway for 3 ticks.

---

## 2. How to run

You need the **JDK 8 or higher** installed.

```
javac *.java
java ATCApp
```

Run these commands inside the project folder.
Works the same in IntelliJ / Eclipse / NetBeans / VS Code: put all `.java`
files in one project and run `ATCApp.java`.

### How to use the app
1. Fill the form on the left and click **Add Flight**.
2. Click **Start Simulation** to make time move (click again to pause).
3. Watch the runways (green = free, red = busy), the queues and the messages.
4. Try adding many landing flights with low fuel to see priority and emergencies.

---

## 3. Project files

| File | Purpose |
|------|---------|
| `Flight.java` | Abstract parent class for all flights |
| `PassengerFlight.java` | Child class - flight with passengers |
| `CargoFlight.java` | Child class - flight with cargo |
| `Runway.java` | One runway, holds the flight currently using it |
| `ControlTower.java` | All the logic: queues, priority, runway assignment |
| `InvalidFlightException.java` | Our own (custom) exception |
| `ATCApp.java` | The Swing window (GUI) and `main` method |

### Class diagram (simple)

```
            Flight  (abstract, implements Comparable)
            /    \
  PassengerFlight  CargoFlight

  ControlTower  has-a  many Flight (in 2 ArrayLists)
  ControlTower  has-a  many Runway (array)
  Runway        has-a  Flight (the one using it)
  ATCApp        has-a  ControlTower
```

---

## 4. OOP and Java concepts used (and where)

| Concept | Where it is used |
|---------|------------------|
| **Class & Object** | Every file; e.g. `new Runway(1)`, `new PassengerFlight(...)` |
| **Encapsulation** | Private fields + getters/setters in `Flight`, `Runway` |
| **Inheritance** | `PassengerFlight` and `CargoFlight` extend `Flight` (`extends`, `super(...)`) |
| **Abstraction** | `Flight` is `abstract` with abstract methods `getType()` and `getExtraInfo()` |
| **Polymorphism** | `Flight f = new CargoFlight(...)`; calling `f.getType()` runs the child's version |
| **Interface** | `Comparable<Flight>` implemented in `Flight` (used to sort by fuel) |
| **Constructors** | All classes |
| **Constants** | `static final` values in `ControlTower` |
| **Arrays** | `Runway[] runways` |
| **ArrayList / Collections** | Queues in `ControlTower`, `Collections.sort(...)` |
| **Loops & conditions** | `for`, `for-each`, `if/else` throughout |
| **Exception handling** | `try/catch`, `throws`, and custom `InvalidFlightException` |
| **Swing GUI** | `JFrame`, `JPanel`, `JTable`, `JButton`, `JComboBox`, layouts |
| **Event handling** | `ActionListener` (anonymous classes) on buttons and the timer |
| **Separation of logic and UI** | `ControlTower` has no GUI code; `ATCApp` only displays |

---

## 5. How the code works

### Flight (abstract class)
Stores flight number, airline, operation (`LANDING`/`TAKEOFF`), fuel and
emergency status. `compareTo` compares fuel so that sorting puts the
lowest-fuel flight first.

### PassengerFlight / CargoFlight
Add one extra field each and give their own answer for `getType()` and
`getExtraInfo()` (polymorphism).

### Runway
Holds the flight using it and a countdown (`ticksLeft`). `tick()` reduces the
countdown and frees the runway when it reaches zero.

### ControlTower
- `addFlight()` checks for errors (throws `InvalidFlightException`), then puts
  the flight in the right queue.
- `tick()` does one step of time:
  1. Runways count down and free themselves.
  2. Waiting landing flights burn 1 fuel; emergency / diversion are checked.
  3. `assignRunways()` gives free runways to waiting flights.
- `assignRunways()` sorts the landing queue by fuel, then gives each free runway
  a landing flight if any, else a takeoff flight.
- Messages are stored in a list; the GUI reads and clears them using `pullMessages()`.

### ATCApp (GUI)
- Left: form to add a flight. Centre: runway status + two tables.
  Bottom: message log, Start/Pause button and statistics.
- A `javax.swing.Timer` calls `tower.tick()` every 2 seconds, then `refresh()`
  redraws the screen.

---

## 6. Sample test

1. Add `AI101`, Air India, Passenger, LANDING, fuel 30, 150 passengers.
2. Add `6E202`, IndiGo, Passenger, LANDING, fuel 30, 180 passengers.
3. Add `FX303`, FedEx, Cargo, LANDING, fuel 8, 20 tonnes.
4. Add `UK404`, Vistara, Passenger, TAKEOFF, fuel 30, 120 passengers.
5. Click Start. The first two flights get the runways right away (nothing else
   was waiting). `FX303` (low fuel) is next in line, ahead of anything with more fuel.
   `UK404` takes off only when no landing flight is waiting.

---

## 7. Possible improvements (for extra marks)

- Save flight history to a file (File I/O).
- Add more runways (change `new ControlTower(2)`).
- Add a `PrivateJet` class (more inheritance).
- Connect to a database using JDBC.
- Add a login screen for the controller.
