package com.wande.mylist.notification.dto;

import java.time.Instant;
import java.util.UUID;

import com.wande.mylist.notification.Notification;

public record NotificationItem(
		UUID id,
		UUID taskId,
		String title,
		String body,
		Instant createdAt,
		boolean read) {

	public static NotificationItem from(Notification notification) {
		var task = notification.getTask();
		return new NotificationItem(
				notification.getId(),
				task == null ? null : task.getId(),
				notification.getTitle(),
				notification.getBody(),
				notification.getCreatedAt(),
				notification.getReadAt() != null);
	}

}
