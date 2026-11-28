package com.wande.mylist.auth;

import java.util.Locale;
import java.util.UUID;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.auth.dto.AuthResponse;
import com.wande.mylist.auth.dto.LoginRequest;
import com.wande.mylist.auth.dto.RegisterRequest;
import com.wande.mylist.category.Category;
import com.wande.mylist.category.CategoryRepository;
import com.wande.mylist.error.ConflictException;
import com.wande.mylist.security.JwtService;
import com.wande.mylist.user.User;
import com.wande.mylist.user.UserRepository;
import com.wande.mylist.user.UserResponse;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final CategoryRepository categoryRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;

	public AuthService(UserRepository userRepository, CategoryRepository categoryRepository,
			PasswordEncoder passwordEncoder, JwtService jwtService) {
		this.userRepository = userRepository;
		this.categoryRepository = categoryRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtService = jwtService;
	}

	@Transactional
	public AuthResponse register(RegisterRequest request) {
		String email = request.email().trim().toLowerCase(Locale.ROOT);
		if (userRepository.existsByEmailIgnoreCase(email)) {
			throw new ConflictException("An account with this email already exists");
		}

		User user = userRepository.save(
				new User(email, passwordEncoder.encode(request.password()), request.displayName().trim()));
		categoryRepository.saveAll(Category.defaultsFor(user));

		return new AuthResponse(jwtService.issueToken(user), UserResponse.from(user));
	}

	@Transactional(readOnly = true)
	public AuthResponse login(LoginRequest request) {
		String email = request.email().trim().toLowerCase(Locale.ROOT);
		User user = userRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw new BadCredentialsException("Invalid email or password");
		}

		return new AuthResponse(jwtService.issueToken(user), UserResponse.from(user));
	}

	@Transactional(readOnly = true)
	public UserResponse me(UUID userId) {
		return userRepository.findById(userId)
				.map(UserResponse::from)
				.orElseThrow(() -> new BadCredentialsException("Authentication required"));
	}

}
