package com.wande.mylist.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
		@NotBlank @Size(max = 60) String name,
		@Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "must be a hex colour like #6366f1") String color) {
}
