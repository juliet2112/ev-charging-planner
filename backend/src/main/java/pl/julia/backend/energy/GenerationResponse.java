package pl.julia.backend.energy;

import java.util.List;

public record GenerationResponse(List<Interval> data) {
    public record Interval(String from, String to, List<FuelShare> generationmix) {}
    public record FuelShare(String fuel, double perc) {}
}
