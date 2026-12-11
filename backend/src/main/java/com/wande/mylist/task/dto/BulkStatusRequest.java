package com.wande.mylist.task.dto;

import java.util.List;
import java.util.UUID;

import com.wande.mylist.task.TaskStatus;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record BulkStatusRequest(
		@NotEmpty List<@NotNull UUID> ids,
		@NotNull TaskStatus status) {
}
