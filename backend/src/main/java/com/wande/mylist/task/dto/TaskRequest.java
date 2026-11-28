package com.wande.mylist.task.dto;

import java.time.LocalDate;
import java.util.UUID;

import com.wande.mylist.task.TaskPriority;
import com.wande.mylist.task.TaskStatus;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TaskRequest(
		@NotBlank @Size(max = 200) String title,
		@Size(max = 5000) String description,
		TaskStatus status,
		TaskPriority priority,
		LocalDate dueDate,
		UUID categoryId) {
}
