package pl.julia.backend.energy;

import java.time.LocalDate;
import java.util.Map;

public record DailyMixResponse(
    LocalDate date,
    Map<String, Double> mix,
    Double cleanShare
){}
