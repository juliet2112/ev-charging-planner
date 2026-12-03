package pl.julia.backend.charger;

import java.time.Instant;

public record BusySlotResponse(
        Instant startsAt,
        Instant endsAt
) {}
