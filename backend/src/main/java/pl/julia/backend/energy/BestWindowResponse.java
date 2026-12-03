package pl.julia.backend.energy;

import java.time.Instant;

public record BestWindowResponse(
        Instant startsAt,
        Instant endsAt,
        double averageCleanShare
) {
}
