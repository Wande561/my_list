package com.wande.mylist.category;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.wande.mylist.user.User;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "categories", uniqueConstraints = @UniqueConstraint(columnNames = { "user_id", "name" }))
public class Category {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id", nullable = false)
	private User user;

	@Column(nullable = false, length = 60)
	private String name;

	@Column(nullable = false, length = 7)
	private String color;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected Category() {
	}

	public Category(User user, String name, String color) {
		this.user = user;
		this.name = name;
		this.color = color;
	}

	/** Every new account starts with a few useful buckets instead of an empty sidebar. */
	public static List<Category> defaultsFor(User user) {
		return List.of(
				new Category(user, "Work", "#6366f1"),
				new Category(user, "Personal", "#10b981"),
				new Category(user, "Studies", "#f59e0b"));
	}

	@PrePersist
	void onCreate() {
		if (createdAt == null) {
			createdAt = Instant.now();
		}
	}

	public UUID getId() {
		return id;
	}

	public User getUser() {
		return user;
	}

	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}

	public String getColor() {
		return color;
	}

	public void setColor(String color) {
		this.color = color;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
