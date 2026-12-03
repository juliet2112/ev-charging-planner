package pl.julia.backend.reservation;

import jakarta.persistence.*;
import pl.julia.backend.charger.Charger;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reservation")
public class Reservation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch= FetchType.LAZY, optional = false)
    @JoinColumn(name = "charger_id", nullable = false)
    private Charger charger;

    @Column(name="client_id", nullable = false)
    private UUID clientId;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Column(name = "ends_at", nullable = false)
    private Instant endsAt;

    public Reservation(Charger charger, UUID clientId, Instant startsAt, Instant endsAt) {
        this.charger = charger;
        this.clientId = clientId;
        this.startsAt = startsAt;
        this.endsAt = endsAt;
    }

    protected Reservation() {

    }

    public Long getId() {
        return id;
    }

    public Charger getCharger() {
        return charger;
    }

    public UUID getClientId() {
        return clientId;
    }

    public Instant getStartsAt() {
        return startsAt;
    }

    public Instant getEndsAt() {
        return endsAt;
    }
}
