package com.wande.mylist.health;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;

import java.sql.Connection;
import java.sql.SQLException;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;

class HealthControllerTest {

	private final DataSource dataSource = mock(DataSource.class);
	private final HealthController controller = new HealthController(dataSource);

	@Test
	void reportsOkWhenDatabaseIsReachable() throws Exception {
		Connection connection = mock(Connection.class);
		given(dataSource.getConnection()).willReturn(connection);
		given(connection.isValid(2)).willReturn(true);

		var response = controller.health();

		assertThat(response.status()).isEqualTo("ok");
		assertThat(response.database()).isEqualTo("up");
		assertThat(response.service()).isEqualTo("mylist-api");
	}

	@Test
	void reportsDegradedWhenDatabaseIsDown() throws Exception {
		given(dataSource.getConnection()).willThrow(new SQLException("connection refused"));

		var response = controller.health();

		assertThat(response.status()).isEqualTo("degraded");
		assertThat(response.database()).isEqualTo("down");
	}

}
