/**
 * Custom exception - thrown when flight details are wrong
 * (e.g. empty flight number or a duplicate flight number).
 */
public class InvalidFlightException extends Exception {

    public InvalidFlightException(String message) {
        super(message);
    }
}
