package com.wande.mylist.notification;

import java.time.Instant;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.error.NotFoundException;
import com.wande.mylist.notification.dto.NotificationItem;
import com.wande.mylist.notification.dto.NotificationsResponse;

@Service
public class NotificationService {

	private final NotificationRepository repository;

	public NotificationService(NotificationRepository repository) {
		this.repository = repository;
	}

	@Transactional(readOnly = true)
	public NotificationsResponse list(UUID userId) {
		var items = repository.findTop20ByUserIdOrderByCreatedAtDesc(userId).stream()
				.map(NotificationItem::from)
				.toList();
		return new NotificationsResponse(items, repository.countByUserIdAndReadAtIsNull(userId));
	}

	@Transactional
	public void markRead(UUID userId, UUID notificationId) {
		Notification notification = repository.findByIdAndUserId(notificationId, userId)
				.orElseThrow(() -> new NotFoundException("Notification not found"));
		notification.markRead();
	}

	@Transactional
	public void markAllRead(UUID userId) {
		repository.markAllRead(userId, Instant.now());
	}

}
