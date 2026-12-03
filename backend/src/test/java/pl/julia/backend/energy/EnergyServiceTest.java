package pl.julia.backend.energy;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

public class EnergyServiceTest {
    private final CarbonIntensityClient client = mock(CarbonIntensityClient.class);
    private final EnergyService service = new EnergyService(client);
    private final LocalDate day = LocalDate.now(ZoneId.of("Europe/London")).plusDays(1);

    @Test
    void bestWindowSelectsHighestAverage(){
        //given
        List<GenerationResponse.Interval> intervals = List.of(
                new GenerationResponse.Interval(day + "T10:00Z", day + "T10:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 20),
                        new GenerationResponse.FuelShare("gas", 80)
                )),
                new GenerationResponse.Interval(day + "T10:30Z", day + "T11:00Z", List.of(
                        new GenerationResponse.FuelShare("wind", 80),
                        new GenerationResponse.FuelShare("gas", 20)
                )),
                new GenerationResponse.Interval(day + "T11:00Z", day + "T11:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 100),
                        new GenerationResponse.FuelShare("gas", 0)
                ))
        );

        GenerationResponse response = new GenerationResponse(new ArrayList<>(intervals));

        when(client.getGeneration(anyString(),anyString())).thenReturn(response);
        //when
        var result = service.getBestWindow(1).orElseThrow();

        //then
        assertEquals(90.0, result.averageCleanShare(), 0.0001);
    }

    @Test
    void bestWindowCanCrossMidnight(){
        //given
        LocalDate nextDay = day.plusDays(1);

        List<GenerationResponse.Interval> intervals = List.of(
                new GenerationResponse.Interval(day + "T23:30Z", nextDay + "T00:00Z", List.of(
                        new GenerationResponse.FuelShare("wind", 60),
                        new GenerationResponse.FuelShare("gas", 40)
                )),
                new GenerationResponse.Interval(nextDay + "T00:00Z", nextDay + "T00:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 80),
                        new GenerationResponse.FuelShare("gas", 20)
                ))
        );

        GenerationResponse response = new GenerationResponse(new ArrayList<>(intervals));

        when(client.getGeneration(anyString(),anyString())).thenReturn(response);
        //when
        var result = service.getBestWindow(1).orElseThrow();

        //then
        assertEquals(Instant.parse(day + "T23:30:00Z"), result.startsAt());
        assertEquals(Instant.parse(nextDay + "T00:30:00Z"), result.endsAt());
        assertEquals(70.0, result.averageCleanShare(), 0.0001);
    }

    @Test
    void bestWindowRejectsGap(){
        //given
        List<GenerationResponse.Interval> intervals = List.of(
                new GenerationResponse.Interval(day + "T10:00Z", day + "T10:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 60),
                        new GenerationResponse.FuelShare("gas", 40)
                )),
                new GenerationResponse.Interval(day + "T11:00Z", day + "T11:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 80),
                        new GenerationResponse.FuelShare("gas", 20)
                ))
        );

        GenerationResponse response = new GenerationResponse(new ArrayList<>(intervals));

        when(client.getGeneration(anyString(),anyString())).thenReturn(response);
        //when
        var result = service.getBestWindow(1);

        //then
        assertTrue(service.getBestWindow(1).isEmpty());
    }

    @Test
    void dailyMixAveragesAvailableIntervals(){
        //given
        LocalDate today = LocalDate.now(ZoneId.of("Europe/London"));
        List<GenerationResponse.Interval> intervals = List.of(
                new GenerationResponse.Interval(today + "T10:00Z", today + "T10:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 20),
                        new GenerationResponse.FuelShare("gas", 70),
                        new GenerationResponse.FuelShare("nuclear", 10)
                )),
                new GenerationResponse.Interval(today + "T11:00Z", today + "T11:30Z", List.of(
                        new GenerationResponse.FuelShare("wind", 40),
                        new GenerationResponse.FuelShare("gas", 40),
                        new GenerationResponse.FuelShare("nuclear", 20)
                ))
        );

        GenerationResponse response = new GenerationResponse(new ArrayList<>(intervals));

        when(client.getGeneration(anyString(),anyString())).thenReturn(response);

        //when
        var result = service.getDailyMix();

        //then
        assertEquals(3, result.size());

        var first = result.getFirst();
        assertEquals(today, first.date());
        assertEquals(30.0, first.mix().get("wind"), 0.0001);
        assertEquals(15.0, first.mix().get("nuclear"), 0.0001);
        assertEquals(55.0, first.mix().get("gas"), 0.0001);
        assertEquals(45.0, first.cleanShare(), 0.0001);

        for (int i = 1; i <= 2; i++) {
            var d = result.get(i);
            assertEquals(today.plusDays(i), d.date());
            assertTrue(d.mix().isEmpty());
            assertNull(d.cleanShare());
        }

    }
}
