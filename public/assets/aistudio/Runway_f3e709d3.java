/**
 * Represents one runway. A runway can handle only ONE flight at a time.
 */
public class Runway {

    private int id;
    private Flight currentFlight;   // null means the runway is free
    private int ticksLeft;          // time remaining before runway becomes free

    public Runway(int id) {
        this.id = id;
        this.currentFlight = null;
        this.ticksLeft = 0;
    }

    public int getId()                { return id; }
    public Flight getCurrentFlight()  { return currentFlight; }
    public boolean isFree()           { return currentFlight == null; }

    public void occupy(Flight flight, int time) {
        this.currentFlight = flight;
        this.ticksLeft = time;
    }

    /**
     * Called every tick. Returns the flight that just finished
     * (so the tower can print a message), or null otherwise.
     */
    public Flight tick() {
        if (currentFlight == null) {
            return null;
        }
        ticksLeft--;
        if (ticksLeft <= 0) {
            Flight done = currentFlight;
            currentFlight = null;
            return done;
        }
        return null;
    }
}
