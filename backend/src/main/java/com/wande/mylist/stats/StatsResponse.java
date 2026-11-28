package com.wande.mylist.stats;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record StatsResponse(
		long total,
		long open,
		long completed,
		long overdue,
		long dueToday,
		long completedToday,
		Map<String, Long> byStatus,
		Map<String, Long> byPriority,
		List<CategoryCount> byCategory,
		List<TrendPoint> trend) {

	public record CategoryCount(UUID id, String name, String color, long count) {
	}

	public record TrendPoint(LocalDate date, long created, long completed) {
	}

}
