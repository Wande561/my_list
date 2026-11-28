package com.wande.mylist.health;

import java.sql.Connection;
import java.sql.SQLException;
import java.time.Instant;

import javax.sql.DataSource;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

	private final DataSource dataSource;

	public HealthController(DataSource dataSource) {
		this.dataSource = dataSource;
	}

	public record HealthResponse(String status, String service, String database, Instant timestamp) {
	}

	@GetMapping
	public HealthResponse health() {
		boolean databaseUp = isDatabaseUp();
		return new HealthResponse(
				databaseUp ? "ok" : "degraded",
				"mylist-api",
				databaseUp ? "up" : "down",
				Instant.now());
	}

	private boolean isDatabaseUp() {
		try (Connection connection = dataSource.getConnection()) {
			return connection.isValid(2);
		}
		catch (SQLException ex) {
			return false;
		}
	}

}
