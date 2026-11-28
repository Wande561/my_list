package com.wande.mylist.task.dto;

import com.wande.mylist.task.TaskStatus;

import jakarta.validation.constraints.NotNull;

public record TaskStatusRequest(@NotNull TaskStatus status) {
}
