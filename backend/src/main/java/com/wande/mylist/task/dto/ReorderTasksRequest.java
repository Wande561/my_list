package com.wande.mylist.task.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record ReorderTasksRequest(@NotEmpty List<@NotNull UUID> orderedIds) {
}
