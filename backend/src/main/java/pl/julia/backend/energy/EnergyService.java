package pl.julia.backend.energy;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class EnergyService {
    private final CarbonIntensityClient client;
    private static final ZoneId UK_ZONE = ZoneId.of("Europe/London");
    private static final Set<String> cleanFuels = Set.of("biomass","nuclear","hydro","wind","solar");

    public EnergyService(CarbonIntensityClient client){
        this.client = client;
    }

    private static final DateTimeFormatter API_DATE_FORMAT =
            DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mmX")
                    .withZone(ZoneOffset.UTC);

    public List<DailyMixResponse> getDailyMix(){
        LocalDate today = LocalDate.now(UK_ZONE);
        LocalDate tomorrow = today.plusDays(1);
        LocalDate dayAfterTomorrow = today.plusDays(2);

        Instant from = today.atStartOfDay(UK_ZONE).toInstant();
        Instant to = dayAfterTomorrow.plusDays(1).atStartOfDay(UK_ZONE).toInstant();
        GenerationResponse response = client.getGeneration(
                API_DATE_FORMAT.format(from),
                API_DATE_FORMAT.format(to)
        );

        Map<LocalDate, List<GenerationResponse.Interval>> intervalsByDay = response.data().stream()
                .collect(Collectors.groupingBy(
                        interval -> OffsetDateTime.parse(interval.from())
                                .atZoneSameInstant(UK_ZONE).toLocalDate()));

        List<GenerationResponse.Interval> todayIntervals = intervalsByDay.getOrDefault(today, List.of());
        List<GenerationResponse.Interval> tomorrowIntervals = intervalsByDay.getOrDefault(tomorrow, List.of());
        List<GenerationResponse.Interval> dayAfterTomorrowIntervals = intervalsByDay.getOrDefault(dayAfterTomorrow, List.of());

        Map<String,Double> todayMix = getAverage(todayIntervals);
        Map<String,Double> tomorrowMix = getAverage(tomorrowIntervals);
        Map<String,Double> dayAfterTomorrowMix = getAverage(dayAfterTomorrowIntervals);

        DailyMixResponse todayResponse = new DailyMixResponse(today, todayMix, getCleanShare(todayMix));
        DailyMixResponse tomorrowResponse = new DailyMixResponse(tomorrow, tomorrowMix, getCleanShare(tomorrowMix));
        DailyMixResponse dayAfterTomorrowResponse = new DailyMixResponse(dayAfterTomorrow, dayAfterTomorrowMix, getCleanShare(dayAfterTomorrowMix));

        return List.of(todayResponse, tomorrowResponse, dayAfterTomorrowResponse);

    }

    private Map<String, Double> getAverage(List<GenerationResponse.Interval> intervals){
        return intervals.stream().
                flatMap(interval -> interval.generationmix().stream())
                .collect(Collectors.groupingBy(
                        GenerationResponse.FuelShare::fuel,
                        Collectors.averagingDouble(GenerationResponse.FuelShare::perc)));
    }

    private Double getCleanShare(Map<String, Double> mix){
        return mix.isEmpty() ? null :
                Stream.of("biomass","nuclear","hydro","wind","solar")
                        .mapToDouble(fuel -> mix.getOrDefault(fuel,0.0))
                        .sum();
    }


    public Optional<BestWindowResponse> getBestWindow(int hours){
        if (hours < 1 || hours > 6) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Charging time must be between 1 and 6 hours."
            );
        }
        int k = 2*hours;
        LocalDate today = LocalDate.now(UK_ZONE);
        LocalDate tomorrow = today.plusDays(1);
        LocalDate dayAfterTomorrow = today.plusDays(2);

        Instant from = tomorrow.atStartOfDay(UK_ZONE).toInstant();
        Instant to = dayAfterTomorrow.plusDays(1).atStartOfDay(UK_ZONE).toInstant();
        GenerationResponse response = client.getGeneration(
                API_DATE_FORMAT.format(from),
                API_DATE_FORMAT.format(to)
        );

        List<GenerationResponse.Interval> data = response.data();
        data.sort(Comparator.comparing(GenerationResponse.Interval::from));

        List<Double> shares = data.stream()
                .map(this::cleanShare)
                .toList();

        int bestId = -1;
        double bestSum = 0;
        for (int i = 0; i+k <= shares.size(); i++){

            boolean continuous = true;
            for (int j = i; j < i + k - 1; j++) {
                Instant end = OffsetDateTime.parse(data.get(j).to()).toInstant();
                Instant nextStart = OffsetDateTime.parse(data.get(j + 1).from()).toInstant();

                if (!end.equals(nextStart)) {
                    continuous = false;
                    break;
                }
            }

            if (!continuous) {
                continue;
            }

            double sum = 0.0;
            for (int j = i; j < i + k; j++) {
                sum += shares.get(j);
            }

            if (bestId == -1 || sum > bestSum) {
                bestSum = sum;
                bestId = i;
            }

        }
        if (bestId == -1){
            return Optional.empty();
        }
        Instant startsAt = OffsetDateTime.parse(data.get(bestId).from()).toInstant();
        Instant endsAt = OffsetDateTime.parse(data.get(bestId + k - 1).to()).toInstant();

        return Optional.of(new BestWindowResponse(startsAt, endsAt, bestSum/k));


    }

    private double cleanShare(GenerationResponse.Interval interval){
        return interval.generationmix().stream()
                .filter(share ->cleanFuels.contains(share.fuel()))
                .mapToDouble(GenerationResponse.FuelShare::perc)
                .sum();
    }
}
