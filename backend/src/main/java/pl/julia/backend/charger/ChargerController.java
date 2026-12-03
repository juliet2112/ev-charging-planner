package pl.julia.backend.charger;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import pl.julia.backend.reservation.ReservationRepository;

import java.util.List;

@RestController
public class ChargerController {
    private final ChargerRepository chargerRepository;
    private final ReservationRepository reservationRepository;

    public ChargerController(ChargerRepository chargerRepository, ReservationRepository reservationRepository){
        this.chargerRepository = chargerRepository;
        this.reservationRepository = reservationRepository;
    }

    @GetMapping("/api/chargers")
    public List<Charger> getChargers(){
        return chargerRepository.findAll();
    }

    @GetMapping(("/api/chargers/{id}/busy-slots"))
    public List<BusySlotResponse> getChargerReservations(@PathVariable("id") Long chargerId){
        if (!chargerRepository.existsById(chargerId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Charger not found.");
        }

        return reservationRepository.findByCharger_IdOrderByStartsAtAsc(chargerId)
                .stream()
                .map(r -> new BusySlotResponse(r.getStartsAt(), r.getEndsAt()))
                .toList();
    }
}
