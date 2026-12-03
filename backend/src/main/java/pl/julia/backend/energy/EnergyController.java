package pl.julia.backend.energy;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/energy")
public class EnergyController {
    private final EnergyService energyService;

    public EnergyController(EnergyService energyService){
        this.energyService = energyService;
    }

    @GetMapping("/mix")
    public List<DailyMixResponse> getDailyMix() {
        return energyService.getDailyMix();
    }

    @GetMapping("/best-window")
    public ResponseEntity<BestWindowResponse> getBestWindow(
            @RequestParam("hours") int hours) {
        return ResponseEntity.of(energyService.getBestWindow(hours));
    }

}
