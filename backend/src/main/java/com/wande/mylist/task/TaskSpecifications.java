package com.wande.mylist.task;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;

public final class TaskSpecifications {

	private TaskSpecifications() {
	}

	public static Specification<Task> ownedBy(UUID userId) {
		return (root, query, cb) -> cb.equal(root.get("user").get("id"), userId);
	}

	public static Specification<Task> topLevel() {
		return (root, query, cb) -> cb.isNull(root.get("parent"));
	}

	public static Specification<Task> subtasksOf(UUID parentId) {
		return (root, query, cb) -> cb.equal(root.get("parent").get("id"), parentId);
	}

	public static Specification<Task> matchesSearch(String search) {
		String like = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
		return (root, query, cb) -> {
			Expression<String> description = root.get("description").as(String.class);
			var category = root.join("category", jakarta.persistence.criteria.JoinType.LEFT);
			return cb.or(
					cb.like(cb.lower(root.get("title")), like),
					cb.like(cb.lower(cb.coalesce(description, "")), like),
					cb.like(cb.lower(category.get("name")), like));
		};
	}

	public static Specification<Task> hasStatus(TaskStatus status) {
		return (root, query, cb) -> cb.equal(root.get("status"), status);
	}

	public static Specification<Task> hasPriority(TaskPriority priority) {
		return (root, query, cb) -> cb.equal(root.get("priority"), priority);
	}

	public static Specification<Task> inCategory(UUID categoryId) {
		return (root, query, cb) -> cb.equal(root.get("category").get("id"), categoryId);
	}

	public static Specification<Task> dueBefore(LocalDate date) {
		return (root, query, cb) -> cb.lessThan(root.get("dueDate"), date);
	}

	public static Specification<Task> dueAfter(LocalDate date) {
		return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("dueDate"), date);
	}

	public static Specification<Task> overdue() {
		return (root, query, cb) -> cb.and(
				cb.lessThan(root.get("dueDate"), LocalDate.now()),
				cb.notEqual(root.get("status"), TaskStatus.COMPLETED));
	}

	/**
	 * Applies ordering inside the specification so enums can be sorted by meaning
	 * (HIGH before MEDIUM before LOW) rather than alphabetically.
	 */
	public static Specification<Task> ordered(String field, Sort.Direction direction) {
		return (root, query, cb) -> {
			// Count queries share this specification but must not carry ORDER BY.
			if (Long.class.equals(query.getResultType())) {
				return null;
			}

			Expression<?> expression = switch (field) {
				case "priority" -> cb.selectCase()
						.when(cb.equal(root.get("priority"), TaskPriority.HIGH), 3)
						.when(cb.equal(root.get("priority"), TaskPriority.MEDIUM), 2)
						.otherwise(1);
				case "status" -> cb.selectCase()
						.when(cb.equal(root.get("status"), TaskStatus.PENDING), 1)
						.when(cb.equal(root.get("status"), TaskStatus.IN_PROGRESS), 2)
						.otherwise(3);
				case "dueDate" -> root.get("dueDate");
				case "title" -> root.get("title");
				case "updatedAt" -> root.get("updatedAt");
				case "position" -> root.get("position");
				default -> root.get("createdAt");
			};

			List<Order> orders = new ArrayList<>();
			orders.add(direction.isAscending() ? cb.asc(expression) : cb.desc(expression));
			if (!"createdAt".equals(field)) {
				orders.add(cb.desc(root.get("createdAt")));
			}
			query.orderBy(orders);
			return null;
		};
	}

}
