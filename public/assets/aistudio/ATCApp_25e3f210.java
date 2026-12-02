import javax.swing.*;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.util.ArrayList;

/**
 * The window (GUI) of the Air Traffic Control system. Uses Java Swing.
 */
public class ATCApp extends JFrame {

    private ControlTower tower = new ControlTower(2);   // 2 runways

    // form components
    private JTextField flightField = new JTextField();
    private JTextField airlineField = new JTextField();
    private JComboBox<String> typeBox = new JComboBox<String>(new String[]{"Passenger", "Cargo"});
    private JComboBox<String> operationBox = new JComboBox<String>(new String[]{"LANDING", "TAKEOFF"});
    private JTextField fuelField = new JTextField("30");
    private JTextField extraField = new JTextField("150");
    private JLabel extraLabel = new JLabel("Passengers:");

    // display components
    private JLabel[] runwayLabels;
    private DefaultTableModel landingModel;
    private DefaultTableModel takeoffModel;
    private JTextArea logArea = new JTextArea();
    private JLabel statsLabel = new JLabel();

    private Timer timer;
    private JButton startButton = new JButton("Start Simulation");

    public ATCApp() {
        setTitle("Air Traffic Control System");
        setSize(1000, 650);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setLocationRelativeTo(null);
        setLayout(new BorderLayout(8, 8));

        add(makeTitle(), BorderLayout.NORTH);
        add(makeFormPanel(), BorderLayout.WEST);
        add(makeCenterPanel(), BorderLayout.CENTER);
        add(makeBottomPanel(), BorderLayout.SOUTH);

        // Timer calls tower.tick() every 2 seconds
        timer = new Timer(2000, new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                tower.tick();
                refresh();
            }
        });

        refresh();
    }

    private JPanel makeTitle() {
        JPanel p = new JPanel();
        p.setBackground(new Color(20, 40, 80));
        JLabel l = new JLabel("AIR TRAFFIC CONTROL TOWER");
        l.setForeground(Color.WHITE);
        l.setFont(new Font("SansSerif", Font.BOLD, 22));
        p.add(l);
        return p;
    }

    private JPanel makeFormPanel() {
        JPanel p = new JPanel(new GridLayout(0, 1, 5, 5));
        p.setBorder(BorderFactory.createTitledBorder("New Flight Request"));
        p.setPreferredSize(new Dimension(240, 0));

        p.add(new JLabel("Flight Number (e.g. AI101):"));
        p.add(flightField);
        p.add(new JLabel("Airline:"));
        p.add(airlineField);
        p.add(new JLabel("Flight Type:"));
        p.add(typeBox);
        p.add(new JLabel("Operation:"));
        p.add(operationBox);
        p.add(new JLabel("Fuel (minutes):"));
        p.add(fuelField);
        p.add(extraLabel);
        p.add(extraField);

        // change label when type changes
        typeBox.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                if (typeBox.getSelectedItem().equals("Passenger")) {
                    extraLabel.setText("Passengers:");
                } else {
                    extraLabel.setText("Cargo (tonnes):");
                }
            }
        });

        JButton addButton = new JButton("Add Flight");
        addButton.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                addFlightFromForm();
            }
        });
        p.add(addButton);
        return p;
    }

    private JPanel makeCenterPanel() {
        JPanel center = new JPanel(new BorderLayout(5, 5));

        // runway display
        JPanel runwayPanel = new JPanel(new GridLayout(1, 0, 10, 10));
        runwayPanel.setBorder(BorderFactory.createTitledBorder("Runways"));
        runwayLabels = new JLabel[tower.getRunways().length];
        for (int i = 0; i < runwayLabels.length; i++) {
            runwayLabels[i] = new JLabel("", SwingConstants.CENTER);
            runwayLabels[i].setOpaque(true);
            runwayLabels[i].setPreferredSize(new Dimension(100, 60));
            runwayPanel.add(runwayLabels[i]);
        }
        center.add(runwayPanel, BorderLayout.NORTH);

        // two tables
        String[] columns = {"Flight", "Airline", "Type", "Fuel", "Details", "Status"};
        landingModel = new DefaultTableModel(columns, 0);
        takeoffModel = new DefaultTableModel(columns, 0);

        JPanel tables = new JPanel(new GridLayout(2, 1, 5, 5));
        JScrollPane landingScroll = new JScrollPane(new JTable(landingModel));
        landingScroll.setBorder(BorderFactory.createTitledBorder("Landing Queue (lowest fuel first)"));
        JScrollPane takeoffScroll = new JScrollPane(new JTable(takeoffModel));
        takeoffScroll.setBorder(BorderFactory.createTitledBorder("Takeoff Queue"));
        tables.add(landingScroll);
        tables.add(takeoffScroll);
        center.add(tables, BorderLayout.CENTER);

        return center;
    }

    private JPanel makeBottomPanel() {
        JPanel p = new JPanel(new BorderLayout(5, 5));

        logArea.setEditable(false);
        JScrollPane logScroll = new JScrollPane(logArea);
        logScroll.setBorder(BorderFactory.createTitledBorder("Tower Messages"));
        logScroll.setPreferredSize(new Dimension(0, 150));
        p.add(logScroll, BorderLayout.CENTER);

        JPanel buttons = new JPanel();
        startButton.addActionListener(new ActionListener() {
            public void actionPerformed(ActionEvent e) {
                if (timer.isRunning()) {
                    timer.stop();
                    startButton.setText("Start Simulation");
                } else {
                    timer.start();
                    startButton.setText("Pause Simulation");
                }
            }
        });
        buttons.add(startButton);
        buttons.add(statsLabel);
        p.add(buttons, BorderLayout.SOUTH);
        return p;
    }

    private void addFlightFromForm() {
        try {
            String number = flightField.getText().trim().toUpperCase();
            String airline = airlineField.getText().trim();
            String operation = (String) operationBox.getSelectedItem();
            int fuel = Integer.parseInt(fuelField.getText().trim());
            int extra = Integer.parseInt(extraField.getText().trim());

            if (airline.length() == 0) {
                throw new InvalidFlightException("Airline cannot be empty.");
            }
            if (fuel <= 0 || extra < 0) {
                throw new InvalidFlightException("Fuel must be positive and details cannot be negative.");
            }

            Flight flight;
            if (typeBox.getSelectedItem().equals("Passenger")) {
                flight = new PassengerFlight(number, airline, operation, fuel, extra);
            } else {
                flight = new CargoFlight(number, airline, operation, fuel, extra);
            }

            tower.addFlight(flight);
            flightField.setText("");
            refresh();

        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Fuel and details must be whole numbers.",
                    "Input Error", JOptionPane.ERROR_MESSAGE);
        } catch (InvalidFlightException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(),
                    "Invalid Flight", JOptionPane.ERROR_MESSAGE);
        }
    }

    /** Redraws everything on the screen from the tower's data. */
    private void refresh() {
        // runways
        Runway[] runways = tower.getRunways();
        for (int i = 0; i < runways.length; i++) {
            Flight f = runways[i].getCurrentFlight();
            if (f == null) {
                runwayLabels[i].setText("Runway " + runways[i].getId() + ": FREE");
                runwayLabels[i].setBackground(new Color(120, 200, 120));
            } else {
                runwayLabels[i].setText("Runway " + runways[i].getId() + ": "
                        + f.getFlightNumber() + " (" + f.getOperation() + ")");
                runwayLabels[i].setBackground(new Color(230, 110, 110));
            }
        }

        // tables
        fillTable(landingModel, tower.getLandingQueue());
        fillTable(takeoffModel, tower.getTakeoffQueue());

        // messages
        ArrayList<String> msgs = tower.pullMessages();
        for (String m : msgs) {
            logArea.append(m + "\n");
        }
        logArea.setCaretPosition(logArea.getDocument().getLength());

        // stats
        statsLabel.setText("   Landed: " + tower.getLandedCount()
                + "   |   Taken off: " + tower.getTakenOffCount()
                + "   |   Diverted: " + tower.getDiversionCount());
    }

    private void fillTable(DefaultTableModel model, ArrayList<Flight> flights) {
        model.setRowCount(0);
        for (Flight f : flights) {
            String status = f.isEmergency() ? "EMERGENCY" : "Waiting";
            model.addRow(new Object[]{f.getFlightNumber(), f.getAirline(), f.getType(),
                    f.getFuel(), f.getExtraInfo(), status});
        }
    }

    public static void main(String[] args) {
        SwingUtilities.invokeLater(new Runnable() {
            public void run() {
                new ATCApp().setVisible(true);
            }
        });
    }
}
