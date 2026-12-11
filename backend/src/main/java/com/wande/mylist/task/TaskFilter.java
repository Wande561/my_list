package com.wande.mylist.task;

import java.time.LocalDate;
import java.util.UUID;

public class TaskFilter {

	private String search;
	private TaskStatus status;
	private TaskPriority priority;
	private UUID categoryId;
	private LocalDate dueBefore;
	private LocalDate dueAfter;
	private Boolean overdue;
	private UUID parentId;
	private String sort = "createdAt";
	private String direction = "desc";
	private int page = 0;
	private int size = 20;

	public String getSearch() {
		return search;
	}

	public void setSearch(String search) {
		this.search = search;
	}

	public TaskStatus getStatus() {
		return status;
	}

	public void setStatus(TaskStatus status) {
		this.status = status;
	}

	public TaskPriority getPriority() {
		return priority;
	}

	public void setPriority(TaskPriority priority) {
		this.priority = priority;
	}

	public UUID getCategoryId() {
		return categoryId;
	}

	public void setCategoryId(UUID categoryId) {
		this.categoryId = categoryId;
	}

	public LocalDate getDueBefore() {
		return dueBefore;
	}

	public void setDueBefore(LocalDate dueBefore) {
		this.dueBefore = dueBefore;
	}

	public LocalDate getDueAfter() {
		return dueAfter;
	}

	public void setDueAfter(LocalDate dueAfter) {
		this.dueAfter = dueAfter;
	}

	public Boolean getOverdue() {
		return overdue;
	}

	public void setOverdue(Boolean overdue) {
		this.overdue = overdue;
	}

	public UUID getParentId() {
		return parentId;
	}

	public void setParentId(UUID parentId) {
		this.parentId = parentId;
	}

	public String getSort() {
		return sort;
	}

	public void setSort(String sort) {
		this.sort = sort;
	}

	public String getDirection() {
		return direction;
	}

	public void setDirection(String direction) {
		this.direction = direction;
	}

	public int getPage() {
		return page;
	}

	public void setPage(int page) {
		this.page = page;
	}

	public int getSize() {
		return size;
	}

	public void setSize(int size) {
		this.size = size;
	}

}
