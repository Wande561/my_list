package com.wande.mylist.task;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

	@Override
	@EntityGraph(attributePaths = "category")
	Page<Task> findAll(org.springframework.data.jpa.domain.Specification<Task> spec, Pageable pageable);

	@EntityGraph(attributePaths = "category")
	Optional<Task> findByIdAndUserId(UUID id, UUID userId);

	@EntityGraph(attributePaths = "category")
	List<Task> findAllByParentIdAndUserIdOrderByCreatedAtAsc(UUID parentId, UUID userId);

	List<Task> findAllByUserIdOrderByCreatedAtAsc(UUID userId);

	long countByUserIdAndParentIsNull(UUID userId);

	long countByUserIdAndDueDateBeforeAndStatusNotAndParentIsNull(UUID userId, LocalDate date,
			TaskStatus status);

	long countByUserIdAndDueDateAndStatusNotAndParentIsNull(UUID userId, LocalDate date, TaskStatus status);

	long countByUserIdAndCompletedAtGreaterThanEqualAndParentIsNull(UUID userId, Instant instant);

	@Query("""
			select coalesce(max(t.position), -1) from Task t
			where t.user.id = :userId and t.parent is null
			""")
	int findMaxPosition(@Param("userId") UUID userId);

	List<Task> findAllByIdInAndUserId(Collection<UUID> ids, UUID userId);

	@Query("""
			select t.status, count(t) from Task t
			where t.user.id = :userId and t.parent is null
			group by t.status
			""")
	List<Object[]> countByStatus(@Param("userId") UUID userId);

	@Query("""
			select t.priority, count(t) from Task t
			where t.user.id = :userId and t.parent is null
			group by t.priority
			""")
	List<Object[]> countByPriority(@Param("userId") UUID userId);

	/** Includes an "uncategorised" row where category is null (left join keeps those tasks). */
	@Query("""
			select c.id, c.name, c.color, count(t)
			from Task t left join t.category c
			where t.user.id = :userId and t.parent is null
			group by c.id, c.name, c.color
			order by count(t) desc
			""")
	List<Object[]> countByCategory(@Param("userId") UUID userId);

	@Query(value = """
			SELECT to_char(d.day, 'YYYY-MM-DD') AS day,
			       COALESCE(c.created, 0) AS created_count,
			       COALESCE(done.completed, 0) AS completed_count
			FROM generate_series(CAST(:from AS date), CAST(:to AS date), interval '1 day') AS d(day)
			LEFT JOIN (
			    SELECT date(created_at) AS day, count(*) AS created
			    FROM tasks WHERE user_id = :userId AND parent_task_id IS NULL GROUP BY 1
			) c ON c.day = d.day
			LEFT JOIN (
			    SELECT date(completed_at) AS day, count(*) AS completed
			    FROM tasks
			    WHERE user_id = :userId AND parent_task_id IS NULL AND completed_at IS NOT NULL
			    GROUP BY 1
			) done ON done.day = d.day
			ORDER BY d.day
			""", nativeQuery = true)
	List<Object[]> completionTrend(@Param("userId") UUID userId, @Param("from") LocalDate from,
			@Param("to") LocalDate to);

	@Query("""
			select t from Task t
			where t.remindAt is not null and t.remindedAt is null
			  and t.remindAt <= :now
			  and t.status <> :status
			order by t.remindAt
			""")
	List<Task> findDueReminders(@Param("now") Instant now, @Param("status") TaskStatus status,
			Pageable pageable);

}
