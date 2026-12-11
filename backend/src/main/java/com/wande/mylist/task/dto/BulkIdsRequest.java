package com.wande.mylist.task.dto;

import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

public record BulkIdsRequest(@NotEmpty List<@NotNull UUID> ids) {
}
