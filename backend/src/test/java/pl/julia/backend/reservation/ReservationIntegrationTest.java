package pl.julia.backend.reservation;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:tc:postgresql:18:///reservation_test",
        "spring.datasource.driver-class-name=org.testcontainers.jdbc.ContainerDatabaseDriver",
        "spring.datasource.username=test",
        "spring.datasource.password=test",
        "spring.sql.init.mode=always",
        "spring.sql.init.schema-locations=file:./sql/001_chargers.sql,file:./sql/002_reservations.sql",
        "spring.jpa.hibernate.ddl-auto=validate"
})

public class ReservationIntegrationTest {
    @Autowired
    private ReservationController controller;

    @Autowired
    private JdbcTemplate jdbc;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(controller).build();
        jdbc.update("DELETE FROM reservation");
    }

    @Test
    void overlappingReservationReturnsConflict() throws Exception{
        //given
        Instant start = Instant.now().plus(1, ChronoUnit.DAYS)
                .truncatedTo(ChronoUnit.HOURS);

        //when/then
        mvc.perform(post("/api/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(start, 2)))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(start.plus(1, ChronoUnit.HOURS), 2)))
                .andExpect(status().isConflict());

        assertEquals(1, jdbc.queryForObject(
                "SELECT COUNT(*) FROM reservation", Integer.class));

    }

    @Test
    void adjacentReservationsAreAllowed() throws Exception{
        //given
        Instant start = Instant.now().plus(1, ChronoUnit.DAYS)
                .truncatedTo(ChronoUnit.HOURS);

        //when/then
        mvc.perform(post("/api/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(start, 2)))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/reservations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(start.plus(2, ChronoUnit.HOURS), 2)))
                .andExpect(status().isCreated());

        assertEquals(2, jdbc.queryForObject(
                "SELECT COUNT(*) FROM reservation", Integer.class));
    }

    private String requestBody(Instant start, int hours) {
        return """
                {
                  "chargerId": 1,
                  "clientId": "%s",
                  "startsAt": "%s",
                  "hours": %d
                }
                """.formatted(UUID.randomUUID(), start, hours);
    }
}
