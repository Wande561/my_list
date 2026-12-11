package com.wande.mylist.reminder;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "app.reminders.enabled", havingValue = "true", matchIfMissing = true)
public class ReminderScheduler {

	private final ReminderService reminderService;

	public ReminderScheduler(ReminderService reminderService) {
		this.reminderService = reminderService;
	}

	@Scheduled(fixedDelayString = "${app.reminders.scan-interval:60000}", initialDelay = 30_000)
	void scan() {
		reminderService.scanDue();
	}

}
