package com.wande.mylist.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class RecurrenceApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void completingAWeeklyTaskSpawnsTheNextOccurrence() throws Exception {
		String token = register("recurring@example.com");
		String id = createTask(token, """
				{"title":"Weekly review","priority":"HIGH","recurrence":"WEEKLY","dueDate":"2026-01-01"}
				""");

		complete(id, token);

		MvcResult result = mockMvc.perform(get("/api/tasks")
						.param("search", "Weekly review")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andReturn();

		String body = body(result);
		assertThat(JsonPath.<Integer>read(body, "$.totalElements")).isEqualTo(2);

		List<String> pendingDueDates = JsonPath.read(body, "$.content[?(@.status=='PENDING')].dueDate");
		assertThat(pendingDueDates).containsExactly("2026-01-08");

		List<String> pendingRecurrences = JsonPath.read(body, "$.content[?(@.status=='PENDING')].recurrence");
		assertThat(pendingRecurrences).containsExactly("WEEKLY");
	}

	@Test
	void doesNotSpawnTwiceWhenReopenedAndCompletedAgain() throws Exception {
		String token = register("recurring-twice@example.com");
		String id = createTask(token, """
				{"title":"Daily habit","recurrence":"DAILY","dueDate":"2026-02-01"}
				""");

		complete(id, token);
		reopen(id, token);
		complete(id, token);

		MvcResult result = mockMvc.perform(get("/api/tasks")
						.param("search", "Daily habit")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andReturn();

		assertThat(JsonPath.<Integer>read(body(result), "$.totalElements")).isEqualTo(2);
	}

	@Test
	void nonRecurringTasksDoNotSpawn() throws Exception {
		String token = register("recurring-none@example.com");
		String id = createTask(token, """
				{"title":"One off"}
				""");

		complete(id, token);

		MvcResult result = mockMvc.perform(get("/api/tasks")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andReturn();

		List<?> content = JsonPath.read(body(result), "$.content");
		assertThat(content).hasSize(1);
	}

	private void complete(String id, String token) throws Exception {
		mockMvc.perform(patch("/api/tasks/{id}/status", id)
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"COMPLETED"}
								"""))
				.andExpect(status().isOk());
	}

	private void reopen(String id, String token) throws Exception {
		mockMvc.perform(patch("/api/tasks/{id}/status", id)
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"PENDING"}
								"""))
				.andExpect(status().isOk());
	}

}
