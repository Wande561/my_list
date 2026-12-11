package com.wande.mylist.export;

import java.time.Instant;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.category.CategoryRepository;
import com.wande.mylist.category.dto.CategoryResponse;
import com.wande.mylist.task.TaskRepository;
import com.wande.mylist.task.dto.TaskResponse;

@Service
public class ExportService {

	private final CategoryRepository categoryRepository;
	private final TaskRepository taskRepository;

	public ExportService(CategoryRepository categoryRepository, TaskRepository taskRepository) {
		this.categoryRepository = categoryRepository;
		this.taskRepository = taskRepository;
	}

	@Transactional(readOnly = true)
	public ExportResponse export(UUID userId) {
		var lists = categoryRepository.findAllByUserIdOrderByNameAsc(userId).stream()
				.map(CategoryResponse::from)
				.toList();
		var tasks = taskRepository.findAllByUserIdOrderByCreatedAtAsc(userId).stream()
				.map(TaskResponse::from)
				.toList();
		return new ExportResponse(Instant.now(), lists, tasks);
	}

}
