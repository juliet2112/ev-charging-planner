package pl.julia.backend.energy;

import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.net.URI;

@Component
public class CarbonIntensityClient {

    private final RestClient restClient = RestClient.create("https://api.carbonintensity.org.uk");

    public GenerationResponse getGeneration(String from, String to){
        URI uri = URI.create(
                "https://api.carbonintensity.org.uk/generation/" + from + "/" + to
        );
        return restClient.get()
                .uri(uri)
                .retrieve()
                .body(GenerationResponse.class);
    }
}
