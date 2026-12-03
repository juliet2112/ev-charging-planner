package pl.julia.backend.reservation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {
    List<Reservation> findByClientIdOrderByStartsAtAsc(UUID clientId);
    @Modifying
    @Transactional
    @Query("delete from Reservation r where r.id = :id and r.clientId = :clientId")
    int cancelByIdAndClientId(@Param("id") Long id, @Param("clientId") UUID clientId);
    List<Reservation> findByCharger_IdOrderByStartsAtAsc(Long chargerId);
}
