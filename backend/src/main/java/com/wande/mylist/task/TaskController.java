package com.wande.mylist.task;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.wande.mylist.common.PageResponse;
import com.wande.mylist.security.UserPrincipal;
import com.wande.mylist.task.dto.ReorderTasksRequest;
import com.wande.mylist.task.dto.TaskRequest;
import com.wande.mylist.task.dto.TaskResponse;
import com.wande.mylist.task.dto.TaskStatusRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

	private final TaskService taskService;

	public TaskController(TaskService taskService) {
		this.taskService = taskService;
	}

	@GetMapping
	public PageResponse<TaskResponse> list(@AuthenticationPrincipal UserPrincipal principal,
			@ModelAttribute TaskFilter filter) {
		return taskService.list(principal.id(), filter);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public TaskResponse create(@AuthenticationPrincipal UserPrincipal principal,
			@Valid @RequestBody TaskRequest request) {
		return taskService.create(principal.id(), request);
	}

	@GetMapping("/{id}")
	public TaskResponse get(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
		return taskService.get(principal.id(), id);
	}

	@GetMapping("/{id}/subtasks")
	public java.util.List<TaskResponse> subtasks(@AuthenticationPrincipal UserPrincipal principal,
			@PathVariable UUID id) {
		return taskService.listSubtasks(principal.id(), id);
	}

	@PutMapping("/{id}")
	public TaskResponse update(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id,
			@Valid @RequestBody TaskRequest request) {
		return taskService.update(principal.id(), id, request);
	}

	@PatchMapping("/{id}/status")
	public TaskResponse updateStatus(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id,
			@Valid @RequestBody TaskStatusRequest request) {
		return taskService.updateStatus(principal.id(), id, request.status());
	}

	@PatchMapping("/bulk/status")
	public com.wande.mylist.task.dto.BulkResult bulkStatus(
			@AuthenticationPrincipal UserPrincipal principal,
			@Valid @RequestBody com.wande.mylist.task.dto.BulkStatusRequest request) {
		return new com.wande.mylist.task.dto.BulkResult(
				taskService.bulkUpdateStatus(principal.id(), request.ids(), request.status()));
	}

	@PatchMapping("/bulk/move")
	public com.wande.mylist.task.dto.BulkResult bulkMove(
			@AuthenticationPrincipal UserPrincipal principal,
			@Valid @RequestBody com.wande.mylist.task.dto.BulkMoveRequest request) {
		return new com.wande.mylist.task.dto.BulkResult(
				taskService.bulkMove(principal.id(), request.ids(), request.categoryId()));
	}

	@PostMapping("/bulk/delete")
	public com.wande.mylist.task.dto.BulkResult bulkDelete(
			@AuthenticationPrincipal UserPrincipal principal,
			@Valid @RequestBody com.wande.mylist.task.dto.BulkIdsRequest request) {
		return new com.wande.mylist.task.dto.BulkResult(
				taskService.bulkDelete(principal.id(), request.ids()));
	}

	@PatchMapping("/order")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void reorder(@AuthenticationPrincipal UserPrincipal principal,
			@Valid @RequestBody ReorderTasksRequest request) {
		taskService.reorder(principal.id(), request.orderedIds());
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@AuthenticationPrincipal UserPrincipal principal, @PathVariable UUID id) {
		taskService.delete(principal.id(), id);
	}

}
