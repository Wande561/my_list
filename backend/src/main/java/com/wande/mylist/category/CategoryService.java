package com.wande.mylist.category;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.category.dto.CategoryRequest;
import com.wande.mylist.category.dto.CategoryResponse;
import com.wande.mylist.error.ConflictException;
import com.wande.mylist.error.NotFoundException;
import com.wande.mylist.user.User;
import com.wande.mylist.user.UserRepository;

@Service
public class CategoryService {

	private static final String DEFAULT_COLOR = "#6366f1";

	private final CategoryRepository categoryRepository;
	private final UserRepository userRepository;

	public CategoryService(CategoryRepository categoryRepository, UserRepository userRepository) {
		this.categoryRepository = categoryRepository;
		this.userRepository = userRepository;
	}

	@Transactional(readOnly = true)
	public List<CategoryResponse> list(UUID userId) {
		return categoryRepository.findAllByUserIdOrderByNameAsc(userId).stream()
				.map(CategoryResponse::from)
				.toList();
	}

	@Transactional
	public CategoryResponse create(UUID userId, CategoryRequest request) {
		String name = request.name().trim();
		if (categoryRepository.existsByUserIdAndNameIgnoreCase(userId, name)) {
			throw new ConflictException("A category named '" + name + "' already exists");
		}

		User user = userRepository.getReferenceById(userId);
		Category category = categoryRepository.save(new Category(user, name, colorOrDefault(request.color())));
		return CategoryResponse.from(category);
	}

	@Transactional
	public CategoryResponse update(UUID userId, UUID categoryId, CategoryRequest request) {
		Category category = requireOwned(userId, categoryId);
		String name = request.name().trim();

		if (categoryRepository.existsByUserIdAndNameIgnoreCaseAndIdNot(userId, name, categoryId)) {
			throw new ConflictException("A category named '" + name + "' already exists");
		}

		category.setName(name);
		category.setColor(colorOrDefault(request.color()));
		return CategoryResponse.from(category);
	}

	@Transactional
	public void delete(UUID userId, UUID categoryId) {
		Category category = requireOwned(userId, categoryId);
		// tasks.category_id is ON DELETE SET NULL, so tasks survive their category.
		categoryRepository.delete(category);
	}

	public Category requireOwned(UUID userId, UUID categoryId) {
		return categoryRepository.findByIdAndUserId(categoryId, userId)
				.orElseThrow(() -> new NotFoundException("Category not found"));
	}

	private static String colorOrDefault(String color) {
		return color == null ? DEFAULT_COLOR : color;
	}

}
