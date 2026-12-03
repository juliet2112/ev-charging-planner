package pl.julia.backend.reservation;

import java.time.Instant;

public record ReservationResponse(
        Long id,
        Long chargerId,
        Instant startsAt,
        Instant endsAt
) {}

