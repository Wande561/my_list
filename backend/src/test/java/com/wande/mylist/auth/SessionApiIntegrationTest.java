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

import jakarta.servlet.http.Cookie;

class SessionApiIntegrationTest extends IntegrationTestSupport {

	@Test
	void registerSetsAHardenedRefreshCookieAndAccessToken() throws Exception {
		MvcResult result = registerResult("session@example.com", "password123");

		String setCookie = result.getResponse().getHeader("Set-Cookie");
		assertThat(setCookie)
				.contains(AuthController.REFRESH_COOKIE + "=")
				.contains("HttpOnly")
				.contains("Path=/api/auth")
				.contains("SameSite=Lax");
		assertThat(JsonPath.<String>read(body(result), "$.token")).isNotBlank();
	}

	@Test
	void refreshRotatesTheTokenAndRevokesTheOldOne() throws Exception {
		MvcResult registered = registerResult("rotate@example.com", "password123");
		String originalCookie = refreshCookieValue(registered);

		MvcResult refreshed = mockMvc.perform(post("/api/auth/refresh")
						.cookie(new Cookie(AuthController.REFRESH_COOKIE, originalCookie)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.token").isNotEmpty())
				.andExpect(jsonPath("$.user.email").value("rotate@example.com"))
				.andReturn();

		String rotatedCookie = refreshCookieValue(refreshed);
		assertThat(rotatedCookie).isNotEqualTo(originalCookie);

		// The old cookie was revoked by rotation.
		mockMvc.perform(post("/api/auth/refresh")
						.cookie(new Cookie(AuthController.REFRESH_COOKIE, originalCookie)))
				.andExpect(status().isUnauthorized());

		// The rotated cookie still works and yields a usable access token.
		MvcResult second = mockMvc.perform(post("/api/auth/refresh")
						.cookie(new Cookie(AuthController.REFRESH_COOKIE, rotatedCookie)))
				.andExpect(status().isOk())
				.andReturn();

		String accessToken = JsonPath.read(body(second), "$.token");
		mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + accessToken))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.email").value("rotate@example.com"));
	}

	@Test
	void refreshRequiresTheCookie() throws Exception {
		mockMvc.perform(post("/api/auth/refresh"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void logoutRevokesTheRefreshToken() throws Exception {
		MvcResult registered = registerResult("logout@example.com", "password123");
		String refreshCookie = refreshCookieValue(registered);

		MvcResult logout = mockMvc.perform(post("/api/auth/logout")
						.cookie(new Cookie(AuthController.REFRESH_COOKIE, refreshCookie)))
				.andExpect(status().isNoContent())
				.andReturn();
		assertThat(logout.getResponse().getHeader("Set-Cookie")).contains("Max-Age=0");

		mockMvc.perform(post("/api/auth/refresh")
						.cookie(new Cookie(AuthController.REFRESH_COOKIE, refreshCookie)))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void throttlesRepeatedFailedLogins() throws Exception {
		register("throttle@example.com", "password123");

		for (int attempt = 1; attempt <= 5; attempt++) {
			mockMvc.perform(post("/api/auth/login")
							.contentType(MediaType.APPLICATION_JSON)
							.content("""
									{"email":"throttle@example.com","password":"wrong-password"}
									"""))
					.andExpect(status().isUnauthorized());
		}

		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"throttle@example.com","password":"wrong-password"}
								"""))
				.andExpect(status().isTooManyRequests());

		// Even the correct password is blocked for the rest of the window.
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"throttle@example.com","password":"password123"}
								"""))
				.andExpect(status().isTooManyRequests());
	}

	@Test
	void successfulLoginClearsTheFailureCounter() throws Exception {
		register("reset@example.com", "password123");

		for (int attempt = 1; attempt <= 4; attempt++) {
			mockMvc.perform(post("/api/auth/login")
							.contentType(MediaType.APPLICATION_JSON)
							.content("""
									{"email":"reset@example.com","password":"wrong-password"}
									"""))
					.andExpect(status().isUnauthorized());
		}

		MvcResult login = mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"reset@example.com","password":"password123"}
								"""))
				.andExpect(status().isOk())
				.andReturn();
		assertThat(refreshCookieValue(login)).isNotBlank();

		// Counter cleared: another wrong attempt is a 401, not a 429.
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"email":"reset@example.com","password":"wrong-password"}
								"""))
				.andExpect(status().isUnauthorized());
	}

}
