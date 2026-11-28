package com.wande.mylist.category.dto;

import java.util.UUID;

import com.wande.mylist.category.Category;

public record CategoryResponse(UUID id, String name, String color) {

	public static CategoryResponse from(Category category) {
		return new CategoryResponse(category.getId(), category.getName(), category.getColor());
	}

}
