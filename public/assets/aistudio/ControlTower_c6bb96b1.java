import java.util.ArrayList;
import java.util.Collections;

/**
 * The brain of the program. Holds the queues and runways and decides
 * which flight gets which runway. Has NO GUI code (separation of logic and UI).
 */
public class ControlTower {

    private static final int RUNWAY_TIME = 3;     // ticks a flight uses a runway
    private static final int LOW_FUEL_LIMIT = 5;  // below this -> emergency

    private ArrayList<Flight> landingQueue = new ArrayList<Flight>();
    private ArrayList<Flight> takeoffQueue = new ArrayList<Flight>();
    private ArrayList<String> messages = new ArrayList<String>();
    private Runway[] runways;

    private int landedCount = 0;
    private int takenOffCount = 0;
    private int diversionCount = 0;

    public ControlTower(int numberOfRunways) {
        runways = new Runway[numberOfRunways];
        for (int i = 0; i < numberOfRunways; i++) {
            runways[i] = new Runway(i + 1);
        }
    }

    // ---------- adding flights ----------
    public void addFlight(Flight flight) throws InvalidFlightException {
        if (flight.getFlightNumber().trim().length() == 0) {
            throw new InvalidFlightException("Flight number cannot be empty.");
        }
        if (flightExists(flight.getFlightNumber())) {
            throw new InvalidFlightException("Flight " + flight.getFlightNumber() + " already exists.");
        }

        if (flight.getOperation().equals("LANDING")) {
            landingQueue.add(flight);
            messages.add(flight + " requests LANDING.");
        } else {
            takeoffQueue.add(flight);
            messages.add(flight + " requests TAKEOFF.");
        }
        assignRunways();
    }

    private boolean flightExists(String number) {
        for (Flight f : landingQueue) {
            if (f.getFlightNumber().equalsIgnoreCase(number)) return true;
        }
        for (Flight f : takeoffQueue) {
            if (f.getFlightNumber().equalsIgnoreCase(number)) return true;
        }
        for (Runway r : runways) {
            if (!r.isFree() && r.getCurrentFlight().getFlightNumber().equalsIgnoreCase(number)) {
                return true;
            }
        }
        return false;
    }

    // ---------- one step of the simulation ----------
    public void tick() {
        // 1. Runways work; free the ones that are done
        for (Runway r : runways) {
            Flight done = r.tick();
            if (done != null) {
                if (done.getOperation().equals("LANDING")) {
                    landedCount++;
                    messages.add(done + " has LANDED. Runway " + r.getId() + " is free.");
                } else {
                    takenOffCount++;
                    messages.add(done + " has TAKEN OFF. Runway " + r.getId() + " is free.");
                }
            }
        }

        // 2. Planes waiting in the air burn fuel
        for (int i = landingQueue.size() - 1; i >= 0; i--) {
            Flight f = landingQueue.get(i);
            f.burnFuel();

            if (f.getFuel() == 0) {
                landingQueue.remove(i);
                diversionCount++;
                messages.add("!! " + f + " ran out of waiting time and was DIVERTED to another airport.");
            } else if (f.getFuel() <= LOW_FUEL_LIMIT && !f.isEmergency()) {
                f.setEmergency(true);
                messages.add("!! EMERGENCY: " + f + " is low on fuel!");
            }
        }

        // 3. Give free runways to waiting flights
        assignRunways();
    }

    private void assignRunways() {
        Collections.sort(landingQueue);   // lowest fuel first

        for (Runway r : runways) {
            if (!r.isFree()) continue;

            if (!landingQueue.isEmpty()) {            // landing has priority
                Flight f = landingQueue.remove(0);
                r.occupy(f, RUNWAY_TIME);
                messages.add(f + " cleared to LAND on Runway " + r.getId() + ".");
            } else if (!takeoffQueue.isEmpty()) {
                Flight f = takeoffQueue.remove(0);
                r.occupy(f, RUNWAY_TIME);
                messages.add(f + " cleared for TAKEOFF on Runway " + r.getId() + ".");
            }
        }
    }

    // ---------- getters used by the GUI ----------
    public ArrayList<Flight> getLandingQueue() { return landingQueue; }
    public ArrayList<Flight> getTakeoffQueue() { return takeoffQueue; }
    public Runway[] getRunways()               { return runways; }
    public int getLandedCount()                { return landedCount; }
    public int getTakenOffCount()              { return takenOffCount; }
    public int getDiversionCount()             { return diversionCount; }

    /** Returns all new messages and clears the list. */
    public ArrayList<String> pullMessages() {
        ArrayList<String> copy = new ArrayList<String>(messages);
        messages.clear();
        return copy;
    }
}
