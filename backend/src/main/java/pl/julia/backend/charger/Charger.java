package pl.julia.backend.charger;

import jakarta.persistence.*;

@Entity
@Table(name = "charger")
public class Charger {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private double latitude;

    @Column(nullable = false)
    private double longitude;

    @Column(name = "power_kw", nullable = false)
    private int powerKw;

    public Long getId() {
        return id;
    }

    public double getLatitude() {
        return latitude;
    }

    public double getLongitude() {
        return longitude;
    }

    public int getPowerKw() {
        return powerKw;
    }
}
