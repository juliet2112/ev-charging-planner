package pl.julia.backend.reservation;

import java.time.Instant;
import java.util.UUID;

public record ReservationRequest(
        Long id,
        Long chargerId,
        UUID clientId,
        Instant startsAt,
        int hours
) {}
