package com.wande.mylist.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("integration")
public abstract class IntegrationTestSupport {

	@Autowired
	protected MockMvc mockMvc;

	@Autowired
	protected JdbcTemplate jdbcTemplate;

	@BeforeEach
	void cleanDatabase() {
		jdbcTemplate.execute("TRUNCATE TABLE itest.tasks, itest.categories, itest.users CASCADE");
	}

	protected String register(String email) throws Exception {
		return register(email, "password123");
	}

	protected String register(String email, String password) throws Exception {
		String request = """
				{"email":"%s","password":"%s","displayName":"Test User"}
				""".formatted(email, password);

		MvcResult result = mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content(request))
				.andExpect(status().isCreated())
				.andReturn();

		return JsonPath.read(body(result), "$.token");
	}

	protected String createTask(String token, String json) throws Exception {
		MvcResult result = mockMvc.perform(post("/api/tasks")
				.header("Authorization", "Bearer " + token)
				.contentType(MediaType.APPLICATION_JSON)
				.content(json))
				.andExpect(status().isCreated())
				.andReturn();

		return JsonPath.read(body(result), "$.id");
	}

	protected String categoryId(String token, String name) throws Exception {
		MvcResult result = mockMvc.perform(get("/api/categories")
				.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andReturn();

		java.util.List<String> ids = JsonPath.read(body(result),
				"$[?(@.name=='" + name + "')].id");
		return ids.get(0);
	}

	protected String body(MvcResult result) throws Exception {
		return result.getResponse().getContentAsString();
	}

}
