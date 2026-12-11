package com.wande.mylist.task.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

import com.wande.mylist.task.Recurrence;
import com.wande.mylist.task.TaskPriority;
import com.wande.mylist.task.TaskStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaskRequest(
		@NotBlank @Size(max = 200) String title,
		@Size(max = 5000) String description,
		TaskStatus status,
		TaskPriority priority,
		Recurrence recurrence,
		LocalDate dueDate,
		Instant remindAt,
		UUID categoryId,
		UUID parentId) {
}
