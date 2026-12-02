/**
 * A flight carrying passengers. Inherits from Flight.
 */
public class PassengerFlight extends Flight {

    private int passengers;

    public PassengerFlight(String flightNumber, String airline, String operation,
                           int fuel, int passengers) {
        super(flightNumber, airline, operation, fuel);
        this.passengers = passengers;
    }

    public int getPassengers() { return passengers; }

    public String getType() {
        return "Passenger";
    }

    public String getExtraInfo() {
        return passengers + " passengers";
    }
}
