package com.wande.mylist.export;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class ExportApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void exportsListsAndTasksIncludingSubtasks() throws Exception {
		String token = register("export@example.com");
		String parent = createTask(token, """
				{"title":"Parent"}
				""");
		createTask(token, """
				{"title":"Child","parentId":"%s"}
				""".formatted(parent));

		MvcResult result = mockMvc.perform(get("/api/export")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(header().string("Content-Disposition",
						org.hamcrest.Matchers.containsString("attachment")))
				.andExpect(jsonPath("$.lists.length()").value(3))
				.andExpect(jsonPath("$.tasks.length()").value(2))
				.andReturn();

		var body = body(result);
		List<String> parentTitles = JsonPath.read(body, "$.tasks[?(@.title=='Parent')].title");
		assertThat(parentTitles).containsExactly("Parent");
		List<String> childParents = JsonPath.read(body, "$.tasks[?(@.title=='Child')].parentId");
		assertThat(childParents).containsExactly(parent);
	}

	@Test
	void exportsOnlyTheCurrentUsersData() throws Exception {
		String alice = register("export-alice@example.com");
		String bob = register("export-bob@example.com");
		createTask(alice, """
				{"title":"Alice task"}
				""");

		mockMvc.perform(get("/api/export").header("Authorization", "Bearer " + bob))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.tasks.length()").value(0))
				.andExpect(jsonPath("$.lists.length()").value(3));
	}

	@Test
	void requiresAuthentication() throws Exception {
		mockMvc.perform(get("/api/export"))
				.andExpect(status().isUnauthorized());
	}

}
