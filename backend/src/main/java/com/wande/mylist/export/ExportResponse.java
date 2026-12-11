package com.wande.mylist.export;

import java.time.Instant;
import java.util.List;

import com.wande.mylist.category.dto.CategoryResponse;
import com.wande.mylist.task.dto.TaskResponse;

public record ExportResponse(
		Instant exportedAt,
		List<CategoryResponse> lists,
		List<TaskResponse> tasks) {
}
