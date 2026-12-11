package com.wande.mylist.stats;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class StatsApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void aggregatesTasksForTheCurrentUser() throws Exception {
		String token = register("stats@example.com");
		String work = categoryId(token, "Work");
		String today = LocalDate.now().toString();
		String yesterday = LocalDate.now().minusDays(1).toString();

		createTask(token, """
				{"title":"Overdue","priority":"HIGH","dueDate":"%s"}
				""".formatted(yesterday));
		createTask(token, """
				{"title":"Due today","priority":"MEDIUM","status":"IN_PROGRESS","dueDate":"%s","categoryId":"%s"}
				""".formatted(today, work));
		createTask(token, """
				{"title":"Plain","priority":"LOW"}
				""");
		createTask(token, """
				{"title":"Done","priority":"MEDIUM","status":"COMPLETED","categoryId":"%s"}
				""".formatted(work));

		MvcResult result = mockMvc.perform(get("/api/stats").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.total").value(4))
				.andExpect(jsonPath("$.open").value(3))
				.andExpect(jsonPath("$.completed").value(1))
				.andExpect(jsonPath("$.overdue").value(1))
				.andExpect(jsonPath("$.dueToday").value(1))
				.andExpect(jsonPath("$.completedToday").value(1))
				.andExpect(jsonPath("$.byStatus.PENDING").value(2))
				.andExpect(jsonPath("$.byStatus.IN_PROGRESS").value(1))
				.andExpect(jsonPath("$.byStatus.COMPLETED").value(1))
				.andExpect(jsonPath("$.byPriority.LOW").value(1))
				.andExpect(jsonPath("$.byPriority.MEDIUM").value(2))
				.andExpect(jsonPath("$.byPriority.HIGH").value(1))
				.andReturn();

		List<?> trend = JsonPath.read(body(result), "$.trend");
		assertThat(trend).hasSize(14);

		List<Integer> workCounts = JsonPath.read(body(result), "$.byCategory[?(@.name=='Work')].count");
		assertThat(workCounts).containsExactly(2);

		List<Integer> inboxCounts = JsonPath.read(body(result),
				"$.byCategory[?(@.name=='Uncategorised')].count");
		assertThat(inboxCounts).containsExactly(2);
	}

	@Test
	void clampsTheTrendWindow() throws Exception {
		String token = register("window@example.com");

		mockMvc.perform(get("/api/stats").param("days", "30").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.trend.length()").value(30));

		mockMvc.perform(get("/api/stats").param("days", "9999").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.trend.length()").value(90));

		mockMvc.perform(get("/api/stats").param("days", "1").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.trend.length()").value(7));
	}

	@Test
	void returnsEmptyAggregatesForANewUser() throws Exception {
		String token = register("empty@example.com");

		mockMvc.perform(get("/api/stats").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.total").value(0))
				.andExpect(jsonPath("$.byStatus.PENDING").value(0))
				.andExpect(jsonPath("$.trend.length()").value(14))
				.andExpect(jsonPath("$.byCategory.length()").value(0));
	}

	@Test
	void requiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/stats"))
				.andExpect(status().isUnauthorized());
	}

}
