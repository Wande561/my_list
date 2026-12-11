package com.wande.mylist.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class AuthApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void registersAndReturnsUsableToken() throws Exception {
		MvcResult result = mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"Wande@Example.COM","password":"password123","displayName":"Wande"}
						"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.token").isNotEmpty())
				.andExpect(jsonPath("$.user.email").value("wande@example.com"))
				.andExpect(jsonPath("$.user.displayName").value("Wande"))
				.andReturn();

		String token = JsonPath.read(body(result), "$.token");
		assertThat(token).isNotBlank();

		mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.email").value("wande@example.com"));
	}

	@Test
	void seedsDefaultLists() throws Exception {
		String token = register("lists@example.com");

		mockMvc.perform(get("/api/categories").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[?(@.name=='Personal')]").exists())
				.andExpect(jsonPath("$[?(@.name=='Studies')]").exists())
				.andExpect(jsonPath("$[?(@.name=='Work')]").exists());
	}

	@Test
	void rejectsDuplicateEmailIgnoringCase() throws Exception {
		register("duplicate@example.com");

		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"DUPLICATE@example.com","password":"password123","displayName":"Other"}
						"""))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("An account with this email already exists"));
	}

	@Test
	void validatesRegistrationPayload() throws Exception {
		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"not-an-email","password":"short","displayName":""}
						"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.fieldErrors.email").exists())
				.andExpect(jsonPath("$.fieldErrors.password").exists())
				.andExpect(jsonPath("$.fieldErrors.displayName").exists());
	}

	@Test
	void rejectsWrongPasswordAndUnknownAccount() throws Exception {
		register("login@example.com", "password123");

		mockMvc.perform(post("/api/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"login@example.com","password":"wrong-password"}
						"""))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.message").value("Invalid email or password"));

		mockMvc.perform(post("/api/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"nobody@example.com","password":"password123"}
						"""))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void logsInAndReturnsToken() throws Exception {
		register("returning@example.com");

		mockMvc.perform(post("/api/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"email":"returning@example.com","password":"password123"}
						"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").isNotEmpty())
				.andExpect(jsonPath("$.user.email").value("returning@example.com"));
	}

	@Test
	void protectedEndpointsRequireAToken() throws Exception {
		mockMvc.perform(get("/api/tasks"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.status").value(401));

		mockMvc.perform(get("/api/tasks").header("Authorization", "Bearer not.a.token"))
				.andExpect(status().isUnauthorized());
	}

}
