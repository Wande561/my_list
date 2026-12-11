package com.wande.mylist.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class SubtasksApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void createsSubtasksAndHidesThemFromTheMainList() throws Exception {
		String token = register("subtasks@example.com");
		String work = categoryId(token, "Work");
		String parent = createTask(token, """
				{"title":"Ship release","categoryId":"%s"}
				""".formatted(work));

		MvcResult created = mockMvc.perform(post("/api/tasks")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"Write notes","parentId":"%s"}
								""".formatted(parent)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.parentId").value(parent))
				.andExpect(jsonPath("$.categoryName").value("Work"))
				.andReturn();
		String childId = JsonPath.read(body(created), "$.id");

		// The top-level list only shows the parent.
		mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].id").value(parent));

		mockMvc.perform(get("/api/tasks/{id}/subtasks", parent)
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(1))
				.andExpect(jsonPath("$[0].title").value("Write notes"));

		// Subtasks cannot be nested.
		mockMvc.perform(post("/api/tasks")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"Too deep","parentId":"%s"}
								""".formatted(childId)))
				.andExpect(status().isConflict());

		// Deleting the parent cascades to the subtask.
		mockMvc.perform(delete("/api/tasks/{id}", parent)
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/tasks/{id}", childId)
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isNotFound());
	}

	@Test
	void subtasksAreOwnerScoped() throws Exception {
		String alice = register("subtasks-alice@example.com");
		String bob = register("subtasks-bob@example.com");
		String parent = createTask(alice, """
				{"title":"Alice parent"}
				""");

		mockMvc.perform(get("/api/tasks/{id}/subtasks", parent)
						.header("Authorization", "Bearer " + bob))
				.andExpect(status().isNotFound());
	}

	@Test
	void subtasksDoNotInflateStats() throws Exception {
		String token = register("subtasks-stats@example.com");
		String parent = createTask(token, """
				{"title":"Parent"}
				""");
		createTask(token, """
				{"title":"Child","parentId":"%s"}
				""".formatted(parent));

		mockMvc.perform(get("/api/stats").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.total").value(1))
				.andExpect(jsonPath("$.open").value(1));
	}

}
