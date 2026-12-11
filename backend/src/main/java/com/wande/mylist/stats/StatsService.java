package com.wande.mylist.stats;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.task.TaskPriority;
import com.wande.mylist.task.TaskRepository;
import com.wande.mylist.task.TaskStatus;
import com.wande.mylist.stats.StatsResponse.CategoryCount;
import com.wande.mylist.stats.StatsResponse.TrendPoint;

@Service
public class StatsService {

	private static final int MIN_DAYS = 7;
	private static final int MAX_DAYS = 90;

	private final TaskRepository taskRepository;

	public StatsService(TaskRepository taskRepository) {
		this.taskRepository = taskRepository;
	}

	@Transactional(readOnly = true)
	public StatsResponse stats(UUID userId, int days) {
		int window = Math.min(Math.max(days, MIN_DAYS), MAX_DAYS);
		LocalDate today = LocalDate.now();
		LocalDate from = today.minusDays(window - 1L);
		Instant startOfToday = today.atStartOfDay(ZoneId.systemDefault()).toInstant();

		long total = taskRepository.countByUserIdAndParentIsNull(userId);
		long completed = statusCount(userId).getOrDefault(TaskStatus.COMPLETED.name(), 0L);
		long overdue = taskRepository.countByUserIdAndDueDateBeforeAndStatusNotAndParentIsNull(userId, today,
				TaskStatus.COMPLETED);
		long dueToday = taskRepository.countByUserIdAndDueDateAndStatusNotAndParentIsNull(userId, today, TaskStatus.COMPLETED);
		long completedToday = taskRepository.countByUserIdAndCompletedAtGreaterThanEqualAndParentIsNull(userId, startOfToday);

		Map<String, Long> byStatus = zeroFilledStatuses(statusCount(userId));
		Map<String, Long> byPriority = zeroFilledPriorities(priorityCount(userId));

		List<CategoryCount> byCategory = new ArrayList<>();
		for (Object[] row : taskRepository.countByCategory(userId)) {
			byCategory.add(new CategoryCount(
					(UUID) row[0],
					row[1] == null ? "Uncategorised" : (String) row[1],
					row[2] == null ? "#94a3b8" : (String) row[2],
					((Number) row[3]).longValue()));
		}

		List<TrendPoint> trend = new ArrayList<>();
		for (Object[] row : taskRepository.completionTrend(userId, from, today)) {
			trend.add(new TrendPoint(
					LocalDate.parse((String) row[0]),
					((Number) row[1]).longValue(),
					((Number) row[2]).longValue()));
		}

		return new StatsResponse(
				total,
				total - completed,
				completed,
				overdue,
				dueToday,
				completedToday,
				byStatus,
				byPriority,
				byCategory,
				trend);
	}

	private Map<String, Long> statusCount(UUID userId) {
		Map<String, Long> counts = new LinkedHashMap<>();
		for (Object[] row : taskRepository.countByStatus(userId)) {
			counts.put(((TaskStatus) row[0]).name(), ((Number) row[1]).longValue());
		}
		return counts;
	}

	private Map<String, Long> priorityCount(UUID userId) {
		Map<String, Long> counts = new LinkedHashMap<>();
		for (Object[] row : taskRepository.countByPriority(userId)) {
			counts.put(((TaskPriority) row[0]).name(), ((Number) row[1]).longValue());
		}
		return counts;
	}

	private static Map<String, Long> zeroFilledStatuses(Map<String, Long> counts) {
		Map<String, Long> result = new LinkedHashMap<>();
		for (TaskStatus status : TaskStatus.values()) {
			result.put(status.name(), counts.getOrDefault(status.name(), 0L));
		}
		return result;
	}

	private static Map<String, Long> zeroFilledPriorities(Map<String, Long> counts) {
		Map<String, Long> result = new LinkedHashMap<>();
		for (TaskPriority priority : TaskPriority.values()) {
			result.put(priority.name(), counts.getOrDefault(priority.name(), 0L));
		}
		return result;
	}

}
