package com.wande.mylist.reminder;

import java.time.Instant;
import java.time.LocalDate;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.notification.Notification;
import com.wande.mylist.notification.NotificationRepository;
import com.wande.mylist.task.Task;
import com.wande.mylist.task.TaskRepository;
import com.wande.mylist.task.TaskStatus;

@Service
public class ReminderService {

	private final TaskRepository taskRepository;
	private final NotificationRepository notificationRepository;

	public ReminderService(TaskRepository taskRepository, NotificationRepository notificationRepository) {
		this.taskRepository = taskRepository;
		this.notificationRepository = notificationRepository;
	}

	/**
	 * Creates an in-app notification for every due reminder and marks it sent so
	 * the next scan does not duplicate it.
	 */
	@Transactional
	public int scanDue() {
		Instant now = Instant.now();
		var due = taskRepository.findDueReminders(now, TaskStatus.COMPLETED, PageRequest.of(0, 100));

		for (Task task : due) {
			task.setRemindedAt(now);
			notificationRepository.save(new Notification(task.getUser(), task, task.getTitle(), bodyFor(task)));
		}
		return due.size();
	}

	private static String bodyFor(Task task) {
		LocalDate dueDate = task.getDueDate();
		if (dueDate == null) {
			return "Reminder";
		}
		if (dueDate.isBefore(LocalDate.now())) {
			return "Overdue";
		}
		if (dueDate.isEqual(LocalDate.now())) {
			return "Due today";
		}
		return "Due " + dueDate;
	}

}
