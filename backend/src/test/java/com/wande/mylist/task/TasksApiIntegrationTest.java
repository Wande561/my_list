package com.wande.mylist.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class TasksApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void createsTaskWithDefaultsAndTrimmedTitle() throws Exception {
		String token = register("create@example.com");

		mockMvc.perform(post("/api/tasks")
				.header("Authorization", "Bearer " + token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"  Buy milk  "}
						"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.title").value("Buy milk"))
				.andExpect(jsonPath("$.status").value("PENDING"))
				.andExpect(jsonPath("$.priority").value("MEDIUM"))
				.andExpect(jsonPath("$.categoryId").doesNotExist());
	}

	@Test
	void createsTaskWithCategoryAndFullDetails() throws Exception {
		String token = register("details@example.com");
		String work = categoryId(token, "Work");

		mockMvc.perform(post("/api/tasks")
				.header("Authorization", "Bearer " + token)
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"title":"Ship it","description":"With tests","priority":"HIGH","status":"IN_PROGRESS",
						 "dueDate":"2020-01-01","categoryId":"%s"}
						""".formatted(work)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.categoryName").value("Work"))
				.andExpect(jsonPath("$.dueDate").value("2020-01-01"))
				.andExpect(jsonPath("$.status").value("IN_PROGRESS"));
	}

	@Test
	void filtersSearchesAndSorts() throws Exception {
		String token = register("filters@example.com");
		String personal = categoryId(token, "Personal");

		createTask(token, """
				{"title":"High priority","priority":"HIGH","dueDate":"2020-01-01","categoryId":"%s"}
				""".formatted(personal));
		createTask(token, """
				{"title":"Low priority","priority":"LOW"}
				""");
		createTask(token, """
				{"title":"Done task","priority":"MEDIUM","status":"COMPLETED"}
				""");

		mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(3));

		mockMvc.perform(get("/api/tasks").param("search", "LOW")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].title").value("Low priority"));

		mockMvc.perform(get("/api/tasks").param("priority", "HIGH")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1));

		mockMvc.perform(get("/api/tasks").param("status", "COMPLETED")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1));

		mockMvc.perform(get("/api/tasks").param("categoryId", personal)
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1));

		mockMvc.perform(get("/api/tasks").param("overdue", "true")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].title").value("High priority"));

		mockMvc.perform(get("/api/tasks").param("sort", "priority").param("direction", "desc")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].title").value("High priority"));

		mockMvc.perform(get("/api/tasks").param("sort", "priority").param("direction", "asc")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].title").value("Low priority"));

		mockMvc.perform(get("/api/tasks").param("size", "1")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalPages").value(3))
				.andExpect(jsonPath("$.content.length()").value(1));

		// Unknown sort values fall back instead of failing.
		mockMvc.perform(get("/api/tasks").param("sort", "bogus")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(3));
	}

	@Test
	void completesAndReopensTask() throws Exception {
		String token = register("status@example.com");
		String id = createTask(token, """
				{"title":"Finish me"}
				""");

		MvcResult completed = mockMvc.perform(patch("/api/tasks/{id}/status", id)
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"COMPLETED"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("COMPLETED"))
				.andReturn();
		assertThat((Object) JsonPath.read(body(completed), "$.completedAt")).isNotNull();

		mockMvc.perform(patch("/api/tasks/{id}/status", id)
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"PENDING"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("PENDING"))
				.andExpect(jsonPath("$.completedAt").value((Object) null));
	}

	@Test
	void updatesAndDeletesTask() throws Exception {
		String token = register("crud@example.com");
		String id = createTask(token, """
				{"title":"Old title"}
				""");

		mockMvc.perform(put("/api/tasks/{id}", id)
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"New title","priority":"HIGH","status":"IN_PROGRESS"}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title").value("New title"))
				.andExpect(jsonPath("$.priority").value("HIGH"));

		mockMvc.perform(get("/api/tasks/{id}", id).header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.title").value("New title"));

		mockMvc.perform(delete("/api/tasks/{id}", id).header("Authorization", "Bearer " + token))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/tasks/{id}", id).header("Authorization", "Bearer " + token))
				.andExpect(status().isNotFound());
	}

	@Test
	void isolatesTasksBetweenUsers() throws Exception {
		String alice = register("alice@example.com");
		String bob = register("bob@example.com");
		String id = createTask(alice, """
				{"title":"Alice secret"}
				""");

		mockMvc.perform(get("/api/tasks/{id}", id).header("Authorization", "Bearer " + bob))
				.andExpect(status().isNotFound());

		mockMvc.perform(patch("/api/tasks/{id}/status", id)
						.header("Authorization", "Bearer " + bob)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"status":"COMPLETED"}
								"""))
				.andExpect(status().isNotFound());

		mockMvc.perform(delete("/api/tasks/{id}", id).header("Authorization", "Bearer " + bob))
				.andExpect(status().isNotFound());

		mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + bob))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(0));
	}

	@Test
	void validatesTaskInputAndCategoryOwnership() throws Exception {
		String token = register("validation@example.com");

		mockMvc.perform(post("/api/tasks")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"   "}
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.title").exists());

		mockMvc.perform(post("/api/tasks")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"title":"Ghost","categoryId":"00000000-0000-0000-0000-000000000000"}
								"""))
				.andExpect(status().isNotFound());
	}

	@Test
	void searchesByListName() throws Exception {
		String token = register("search-list@example.com");

		mockMvc.perform(post("/api/categories")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"name":"Errands"}
								"""))
				.andExpect(status().isCreated());
		String errands = categoryId(token, "Errands");

		createTask(token, """
				{"title":"Collect parcel","categoryId":"%s"}
				""".formatted(errands));

		mockMvc.perform(get("/api/tasks").param("search", "errand")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalElements").value(1))
				.andExpect(jsonPath("$.content[0].title").value("Collect parcel"));
	}

	@Test
	void reordersTasksAndSortsByPosition() throws Exception {
		String token = register("order@example.com");
		String first = createTask(token, """
				{"title":"First"}
				""");
		String second = createTask(token, """
				{"title":"Second"}
				""");
		String third = createTask(token, """
				{"title":"Third"}
				""");

		mockMvc.perform(patch("/api/tasks/order")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"orderedIds":["%s","%s","%s"]}
								""".formatted(third, first, second)))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/tasks")
						.param("sort", "position")
						.param("direction", "asc")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].title").value("Third"))
				.andExpect(jsonPath("$.content[1].title").value("First"))
				.andExpect(jsonPath("$.content[2].title").value("Second"));
	}

	@Test
	void rejectsReorderingAnotherUsersTask() throws Exception {
		String alice = register("order-alice@example.com");
		String bob = register("order-bob@example.com");
		String id = createTask(alice, """
				{"title":"Alice only"}
				""");

		mockMvc.perform(patch("/api/tasks/order")
						.header("Authorization", "Bearer " + bob)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"orderedIds":["%s"]}
								""".formatted(id)))
				.andExpect(status().isNotFound());
	}

	@Test
	void categoryCrudAndMembership() throws Exception {
		String token = register("lists@example.com");

		MvcResult created = mockMvc.perform(post("/api/categories")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"name":"  Errands  ","color":"#ec4899"}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.name").value("Errands"))
				.andReturn();
		String id = JsonPath.read(body(created), "$.id");

		mockMvc.perform(post("/api/categories")
						.header("Authorization", "Bearer " + token)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"name":"errands"}
								"""))
				.andExpect(status().isConflict());

		createTask(token, """
				{"title":"Collect parcel","categoryId":"%s"}
				""".formatted(id));

		mockMvc.perform(delete("/api/categories/{id}", id).header("Authorization", "Bearer " + token))
				.andExpect(status().isNoContent());

		// Deleting a list keeps its tasks and clears their category.
		MvcResult tasks = mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andReturn();
		List<String> categoryIds = JsonPath.read(body(tasks), "$.content[*].categoryId");
		assertThat(categoryIds).containsOnlyNulls();
	}

}
