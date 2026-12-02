/**
 * Abstract parent class for all flights.
 * Shows: abstraction, encapsulation, Comparable interface.
 */
public abstract class Flight implements Comparable<Flight> {

    private String flightNumber;
    private String airline;
    private String operation;   // "LANDING" or "TAKEOFF"
    private int fuel;           // fuel left (in minutes of flying time)
    private boolean emergency;

    public Flight(String flightNumber, String airline, String operation, int fuel) {
        this.flightNumber = flightNumber;
        this.airline = airline;
        this.operation = operation;
        this.fuel = fuel;
        this.emergency = false;
    }

    // Abstract methods - every child class MUST write its own version
    public abstract String getType();
    public abstract String getExtraInfo();

    // Getters and setters (encapsulation)
    public String getFlightNumber() { return flightNumber; }
    public String getAirline()      { return airline; }
    public String getOperation()    { return operation; }
    public int getFuel()            { return fuel; }
    public boolean isEmergency()    { return emergency; }

    public void setEmergency(boolean emergency) { this.emergency = emergency; }

    public void burnFuel() {
        if (fuel > 0) {
            fuel--;
        }
    }

    /**
     * Flights with LESS fuel come first in the landing queue.
     */
    public int compareTo(Flight other) {
        return this.fuel - other.fuel;
    }

    public String toString() {
        return flightNumber + " (" + airline + ")";
    }
}
