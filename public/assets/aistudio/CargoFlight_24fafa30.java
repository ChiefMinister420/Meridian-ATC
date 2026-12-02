/**
 * A flight carrying cargo. Inherits from Flight.
 */
public class CargoFlight extends Flight {

    private int cargoWeight;   // in tonnes

    public CargoFlight(String flightNumber, String airline, String operation,
                       int fuel, int cargoWeight) {
        super(flightNumber, airline, operation, fuel);
        this.cargoWeight = cargoWeight;
    }

    public int getCargoWeight() { return cargoWeight; }

    public String getType() {
        return "Cargo";
    }

    public String getExtraInfo() {
        return cargoWeight + " tonnes";
    }
}
