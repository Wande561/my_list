package com.wande.mylist.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import com.wande.mylist.support.IntegrationTestSupport;

class BulkActionsApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void completesMovesAndDeletesInBulk() throws Exception {
		String token = register("bulk@example.com");
		String personal = categoryId(token, "Personal");

		String first = createTask(token, """
				{"title":"One"}
				""");
		String second = createTask(token, """
				{"title":"Two"}
				""");
		String third = createTask(token, """
				{"title":"Three"}
				""");

		mockMvc.perform(patch("/api/tasks/bulk/status")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":["%s","%s"],"status":"COMPLETED"}
								""".formatted(first, second)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.affected").value(2));

		mockMvc.perform(get("/api/tasks").param("status", "COMPLETED")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(2));

		mockMvc.perform(patch("/api/tasks/bulk/move")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":["%s"],"categoryId":"%s"}
								""".formatted(third, personal)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.affected").value(1));

		mockMvc.perform(get("/api/tasks").param("categoryId", personal)
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].title").value("Three"));

		mockMvc.perform(post("/api/tasks/bulk/delete")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":["%s","%s","%s"]}
								""".formatted(first, second, third)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.affected").value(3));

		mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(0));
	}

	@Test
	void bulkCompletingARecurringTaskSpawnsTheNextOne() throws Exception {
		String token = register("bulk-recurring@example.com");
		String id = createTask(token, """
				{"title":"Water plants","recurrence":"DAILY","dueDate":"2026-03-01"}
				""");

		mockMvc.perform(patch("/api/tasks/bulk/status")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":["%s"],"status":"COMPLETED"}
								""".formatted(id)))
				.andExpect(status().isOk());

		mockMvc.perform(get("/api/tasks")
						.param("search", "Water plants")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(2));
	}

	@Test
	void rejectsIdsBelongingToAnotherUser() throws Exception {
		String alice = register("bulk-alice@example.com");
		String bob = register("bulk-bob@example.com");
		String id = createTask(alice, """
				{"title":"Alice only"}
				""");

		mockMvc.perform(patch("/api/tasks/bulk/status")
						.header("Authorization", "Bearer " + bob)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":["%s"],"status":"COMPLETED"}
								""".formatted(id)))
				.andExpect(status().isNotFound());

		mockMvc.perform(post("/api/tasks/bulk/delete")
						.header("Authorization", "Bearer " + bob)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":["%s"]}
								""".formatted(id)))
				.andExpect(status().isNotFound());
	}

	@Test
	void validatesEmptyBulkRequests() throws Exception {
		String token = register("bulk-validation@example.com");

		mockMvc.perform(post("/api/tasks/bulk/delete")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"ids":[]}
								"""))
				.andExpect(status().isBadRequest());
	}

}
