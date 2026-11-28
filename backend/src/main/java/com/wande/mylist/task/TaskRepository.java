package com.wande.mylist.task;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface TaskRepository extends JpaRepository<Task, UUID>, JpaSpecificationExecutor<Task> {

	@Override
	@EntityGraph(attributePaths = "category")
	Page<Task> findAll(org.springframework.data.jpa.domain.Specification<Task> spec, Pageable pageable);

	@EntityGraph(attributePaths = "category")
	Optional<Task> findByIdAndUserId(UUID id, UUID userId);

}
