package com.wande.mylist.task.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.wande.mylist.task.Recurrence;
import com.wande.mylist.task.Task;
import com.wande.mylist.task.TaskPriority;
import com.wande.mylist.task.TaskStatus;

public record TaskResponse(
		UUID id,
		String title,
		String description,
		TaskStatus status,
		TaskPriority priority,
		Recurrence recurrence,
		LocalDate dueDate,
		Instant remindAt,
		UUID parentId,
		UUID categoryId,
		String categoryName,
		String categoryColor,
		Instant completedAt,
		Instant createdAt,
		Instant updatedAt) {

	public static TaskResponse from(Task task) {
		var category = task.getCategory();
		var parent = task.getParent();
		return new TaskResponse(
				task.getId(),
				task.getTitle(),
				task.getDescription(),
				task.getStatus(),
				task.getPriority(),
				task.getRecurrence(),
				task.getDueDate(),
				task.getRemindAt(),
				parent == null ? null : parent.getId(),
				category == null ? null : category.getId(),
				category == null ? null : category.getName(),
				category == null ? null : category.getColor(),
				task.getCompletedAt(),
				task.getCreatedAt(),
				task.getUpdatedAt());
	}

}
