package pl.julia.backend.reservation;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pl.julia.backend.charger.Charger;
import pl.julia.backend.charger.ChargerRepository;
import org.springframework.dao.DataIntegrityViolationException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.sql.SQLException;


@RestController
@RequestMapping("/api/reservations")
public class ReservationController {
    private final ReservationRepository reservationRepository;
    private final ChargerRepository chargerRepository;


    public ReservationController(ReservationRepository reservationRepository, ChargerRepository chargerRepository){
        this.reservationRepository = reservationRepository;
        this.chargerRepository = chargerRepository;
    }

    @GetMapping
    public List<ReservationResponse> getReservations(@RequestParam("clientId") UUID clientId){
        return reservationRepository.findByClientIdOrderByStartsAtAsc(clientId).stream()
                .map(r -> new ReservationResponse(
                        r.getId(),
                        r.getCharger().getId(),
                        r.getStartsAt(),
                        r.getEndsAt()
                )).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse postReservation(@RequestBody ReservationRequest request) {
        int hours = request.hours();
        if (hours < 1 || hours > 6) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Charging time must be between 1 and 6 hours."
            );
        }

        Instant startsAt = request.startsAt();
        if (startsAt == null || startsAt.isBefore(Instant.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start time is required and cannot be in the past."
            );
        }

        if (request.chargerId() == null || request.clientId() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Charger ID and client ID are required."
            );
        }

        Charger charger = chargerRepository.findById(request.chargerId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Charger not found."
                ));

        Instant endsAt = startsAt.plus(hours, ChronoUnit.HOURS);
        Reservation reservation = new Reservation(charger, request.clientId(), startsAt, endsAt);
        Reservation saved;
        try {
            saved = reservationRepository.saveAndFlush(reservation);
        } catch (DataIntegrityViolationException ex) {
            if (ex.getMostSpecificCause() instanceof SQLException sqlException
                    && "23P01".equals(sqlException.getSQLState())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "This charger is already reserved for the selected time."
                );
            }
            throw ex;
        }

        return new ReservationResponse(
                saved.getId(), charger.getId(), saved.getStartsAt(), saved.getEndsAt()
        );
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelReservation(@PathVariable("id") Long id, @RequestParam("clientId") UUID clientId){
        int deleted = reservationRepository.cancelByIdAndClientId(id, clientId);

        if (deleted == 0){
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Reservation not found for this client."
            );
        }

    }

}
