package com.wande.mylist.task;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.category.Category;
import com.wande.mylist.category.CategoryRepository;
import com.wande.mylist.common.PageResponse;
import com.wande.mylist.error.ConflictException;
import com.wande.mylist.error.NotFoundException;
import com.wande.mylist.task.dto.TaskRequest;
import com.wande.mylist.task.dto.TaskResponse;
import com.wande.mylist.user.User;
import com.wande.mylist.user.UserRepository;

import java.util.List;

@Service
public class TaskService {

	private static final Set<String> SORTABLE = Set.of("createdAt", "updatedAt", "dueDate", "title", "priority",
			"status", "position");

	private final TaskRepository taskRepository;
	private final CategoryRepository categoryRepository;
	private final UserRepository userRepository;

	public TaskService(TaskRepository taskRepository, CategoryRepository categoryRepository,
			UserRepository userRepository) {
		this.taskRepository = taskRepository;
		this.categoryRepository = categoryRepository;
		this.userRepository = userRepository;
	}

	@Transactional
	public TaskResponse create(UUID userId, TaskRequest request) {
		User user = userRepository.getReferenceById(userId);
		Task parent = resolveParent(userId, request.parentId());

		Task task = new Task(user, request.title().trim());
		task.setParent(parent);
		task.setPosition(parent == null ? taskRepository.findMaxPosition(userId) + 1 : 0);
		apply(task, request, userId);

		// Subtasks inherit the parent's list unless an explicit one is given.
		if (parent != null && request.categoryId() == null) {
			task.setCategory(parent.getCategory());
		}

		return TaskResponse.from(taskRepository.save(task));
	}

	@Transactional(readOnly = true)
	public PageResponse<TaskResponse> list(UUID userId, TaskFilter filter) {
		Specification<Task> spec = TaskSpecifications.ownedBy(userId);

		if (filter.getParentId() != null) {
			spec = spec.and(TaskSpecifications.subtasksOf(filter.getParentId()));
		}
		else {
			spec = spec.and(TaskSpecifications.topLevel());
		}

		if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
			spec = spec.and(TaskSpecifications.matchesSearch(filter.getSearch()));
		}
		if (filter.getStatus() != null) {
			spec = spec.and(TaskSpecifications.hasStatus(filter.getStatus()));
		}
		if (filter.getPriority() != null) {
			spec = spec.and(TaskSpecifications.hasPriority(filter.getPriority()));
		}
		if (filter.getCategoryId() != null) {
			spec = spec.and(TaskSpecifications.inCategory(filter.getCategoryId()));
		}
		if (filter.getDueBefore() != null) {
			spec = spec.and(TaskSpecifications.dueBefore(filter.getDueBefore()));
		}
		if (filter.getDueAfter() != null) {
			spec = spec.and(TaskSpecifications.dueAfter(filter.getDueAfter()));
		}
		if (Boolean.TRUE.equals(filter.getOverdue())) {
			spec = spec.and(TaskSpecifications.overdue());
		}

		String sortField = SORTABLE.contains(filter.getSort()) ? filter.getSort() : "createdAt";
		Sort.Direction direction = "asc".equalsIgnoreCase(filter.getDirection()) ? Sort.Direction.ASC
				: Sort.Direction.DESC;
		spec = spec.and(TaskSpecifications.ordered(sortField, direction));

		int page = Math.max(filter.getPage(), 0);
		int size = Math.min(Math.max(filter.getSize(), 1), 100);
		Page<TaskResponse> tasks = taskRepository.findAll(spec, PageRequest.of(page, size))
				.map(TaskResponse::from);
		return PageResponse.from(tasks);
	}

	@Transactional(readOnly = true)
	public List<TaskResponse> listSubtasks(UUID userId, UUID parentId) {
		requireOwned(userId, parentId);
		return taskRepository.findAllByParentIdAndUserIdOrderByCreatedAtAsc(parentId, userId).stream()
				.map(TaskResponse::from)
				.toList();
	}

	@Transactional(readOnly = true)
	public TaskResponse get(UUID userId, UUID taskId) {
		return TaskResponse.from(requireOwned(userId, taskId));
	}

	@Transactional
	public TaskResponse update(UUID userId, UUID taskId, TaskRequest request) {
		Task task = requireOwned(userId, taskId);
		boolean wasCompleted = task.getStatus() == TaskStatus.COMPLETED;

		apply(task, request, userId);

		if (!wasCompleted && task.getStatus() == TaskStatus.COMPLETED) {
			spawnNextOccurrence(task);
		}
		return TaskResponse.from(task);
	}

	@Transactional
	public TaskResponse updateStatus(UUID userId, UUID taskId, TaskStatus status) {
		Task task = requireOwned(userId, taskId);
		boolean wasCompleted = task.getStatus() == TaskStatus.COMPLETED;

		task.setStatus(status);

		if (!wasCompleted && status == TaskStatus.COMPLETED) {
			spawnNextOccurrence(task);
		}
		return TaskResponse.from(task);
	}

	@Transactional
	public void reorder(UUID userId, List<UUID> orderedIds) {
		if (orderedIds.isEmpty()) {
			return;
		}

		var tasks = taskRepository.findAllByIdInAndUserId(orderedIds, userId);
		if (tasks.size() != orderedIds.size()) {
			throw new NotFoundException("Task not found");
		}

		var byId = tasks.stream().collect(java.util.stream.Collectors.toMap(Task::getId, task -> task));
		for (int index = 0; index < orderedIds.size(); index++) {
			byId.get(orderedIds.get(index)).setPosition(index);
		}
	}

	@Transactional
	public int bulkUpdateStatus(UUID userId, List<UUID> ids, TaskStatus status) {
		var tasks = ownedTasks(userId, ids);
		for (Task task : tasks) {
			boolean wasCompleted = task.getStatus() == TaskStatus.COMPLETED;
			task.setStatus(status);
			if (!wasCompleted && status == TaskStatus.COMPLETED) {
				spawnNextOccurrence(task);
			}
		}
		return tasks.size();
	}

	@Transactional
	public int bulkMove(UUID userId, List<UUID> ids, UUID categoryId) {
		Category category = resolveCategory(userId, categoryId);
		var tasks = ownedTasks(userId, ids);
		for (Task task : tasks) {
			task.setCategory(category);
		}
		return tasks.size();
	}

	@Transactional
	public int bulkDelete(UUID userId, List<UUID> ids) {
		var tasks = ownedTasks(userId, ids);
		taskRepository.deleteAll(tasks);
		return tasks.size();
	}

	@Transactional
	public void delete(UUID userId, UUID taskId) {
		taskRepository.delete(requireOwned(userId, taskId));
	}

	private List<Task> ownedTasks(UUID userId, List<UUID> ids) {
		var tasks = taskRepository.findAllByIdInAndUserId(ids, userId);
		if (tasks.size() != ids.size()) {
			throw new NotFoundException("Task not found");
		}
		return tasks;
	}

	private Task requireOwned(UUID userId, UUID taskId) {
		return taskRepository.findByIdAndUserId(taskId, userId)
				.orElseThrow(() -> new NotFoundException("Task not found"));
	}

	private Task resolveParent(UUID userId, UUID parentId) {
		if (parentId == null) {
			return null;
		}
		Task parent = requireOwned(userId, parentId);
		if (parent.getParent() != null) {
			throw new ConflictException("Subtasks cannot be nested");
		}
		return parent;
	}

	private void apply(Task task, TaskRequest request, UUID userId) {
		task.setTitle(request.title().trim());
		task.setDescription(normalize(request.description()));
		task.setDueDate(request.dueDate());
		if (request.priority() != null) {
			task.setPriority(request.priority());
		}
		if (request.recurrence() != null) {
			task.setRecurrence(request.recurrence());
		}
		if (request.status() != null) {
			task.setStatus(request.status());
		}
		if (request.remindAt() != null) {
			if (!request.remindAt().equals(task.getRemindAt())) {
				task.setRemindedAt(null);
			}
			task.setRemindAt(request.remindAt());
		}
		else {
			task.setRemindAt(null);
			task.setRemindedAt(null);
		}
		task.setCategory(resolveCategory(userId, request.categoryId()));
	}

	private Category resolveCategory(UUID userId, UUID categoryId) {
		if (categoryId == null) {
			return null;
		}
		return categoryRepository.findByIdAndUserId(categoryId, userId)
				.orElseThrow(() -> new NotFoundException("Category not found"));
	}

	private void spawnNextOccurrence(Task completed) {
		if (completed.getRecurrence() == Recurrence.NONE || completed.getSpawnedAt() != null) {
			return;
		}

		LocalDate base = completed.getDueDate() != null ? completed.getDueDate() : LocalDate.now();
		LocalDate nextDue = switch (completed.getRecurrence()) {
			case DAILY -> base.plusDays(1);
			case WEEKLY -> base.plusWeeks(1);
			case MONTHLY -> base.plusMonths(1);
			case NONE -> base;
		};

		Task next = new Task(completed.getUser(), completed.getTitle());
		next.setDescription(completed.getDescription());
		next.setPriority(completed.getPriority());
		next.setCategory(completed.getCategory());
		next.setParent(completed.getParent());
		next.setRecurrence(completed.getRecurrence());
		next.setDueDate(nextDue);
		next.setPosition(completed.getParent() == null
				? taskRepository.findMaxPosition(completed.getUser().getId()) + 1
				: 0);

		completed.setSpawnedAt(Instant.now());
		taskRepository.save(next);
	}

	private static String normalize(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}

}
