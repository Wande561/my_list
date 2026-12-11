package com.wande.mylist.reminder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MvcResult;

import com.jayway.jsonpath.JsonPath;
import com.wande.mylist.support.IntegrationTestSupport;

class RemindersApiIntegrationTest extends IntegrationTestSupport {

	@Autowired
	private ReminderService reminderService;

	@Test
	void scanCreatesOneNotificationPerDueReminder() throws Exception {
		String token = register("reminders@example.com");
		createTask(token, """
				{"title":"Call bank","remindAt":"2020-01-01T09:00:00Z","dueDate":"2020-01-01"}
				""");

		assertThat(reminderService.scanDue()).isEqualTo(1);
		assertThat(reminderService.scanDue()).isZero();

		MvcResult result = mockMvc.perform(get("/api/notifications")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.unread").value(1))
				.andExpect(jsonPath("$.items.length()").value(1))
				.andExpect(jsonPath("$.items[0].title").value("Call bank"))
				.andExpect(jsonPath("$.items[0].body").value("Overdue"))
				.andExpect(jsonPath("$.items[0].read").value(false))
				.andReturn();

		String notificationId = JsonPath.read(body(result), "$.items[0].id");

		mockMvc.perform(post("/api/notifications/{id}/read", notificationId)
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/notifications").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.unread").value(0))
				.andExpect(jsonPath("$.items[0].read").value(true));
	}

	@Test
	void completedTasksDoNotRemind() throws Exception {
		String token = register("reminders-done@example.com");
		createTask(token, """
				{"title":"Already done","status":"COMPLETED","remindAt":"2020-01-01T09:00:00Z"}
				""");

		assertThat(reminderService.scanDue()).isZero();
	}

	@Test
	void markAllReadClearsTheBadge() throws Exception {
		String token = register("reminders-all@example.com");
		createTask(token, """
				{"title":"One","remindAt":"2020-01-01T09:00:00Z"}
				""");
		createTask(token, """
				{"title":"Two","remindAt":"2020-01-01T10:00:00Z"}
				""");

		assertThat(reminderService.scanDue()).isEqualTo(2);

		mockMvc.perform(post("/api/notifications/read-all")
						.header("Authorization", "Bearer " + token))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/notifications").header("Authorization", "Bearer " + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.unread").value(0))
				.andExpect(jsonPath("$.items.length()").value(2));
	}

	@Test
	void notificationsAreOwnerScoped() throws Exception {
		String alice = register("reminders-alice@example.com");
		String bob = register("reminders-bob@example.com");
		createTask(alice, """
				{"title":"Alice reminder","remindAt":"2020-01-01T09:00:00Z"}
				""");
		reminderService.scanDue();

		mockMvc.perform(get("/api/notifications").header("Authorization", "Bearer " + bob))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.items.length()").value(0));
	}

}
