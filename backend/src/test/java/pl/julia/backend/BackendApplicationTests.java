package pl.julia.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:tc:postgresql:18:///reservation_test",
		"spring.datasource.driver-class-name=org.testcontainers.jdbc.ContainerDatabaseDriver",
		"spring.datasource.username=test",
		"spring.datasource.password=test",
		"spring.sql.init.mode=always",
		"spring.sql.init.schema-locations=file:./sql/001_chargers.sql,file:./sql/002_reservations.sql",
		"spring.jpa.hibernate.ddl-auto=validate"
})
class
BackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
