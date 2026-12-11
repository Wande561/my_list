package com.wande.mylist.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.wande.mylist.auth.dto.AuthResponse;
import com.wande.mylist.auth.dto.LoginRequest;
import com.wande.mylist.auth.dto.RegisterRequest;
import com.wande.mylist.security.JwtService;
import com.wande.mylist.security.UserPrincipal;
import com.wande.mylist.user.User;
import com.wande.mylist.user.UserRepository;
import com.wande.mylist.user.UserResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	public static final String REFRESH_COOKIE = "mylist_refresh";
	private static final String COOKIE_PATH = "/api/auth";

	private final AuthService authService;
	private final RefreshTokenService refreshTokenService;
	private final JwtService jwtService;
	private final UserRepository userRepository;
	private final boolean secureCookie;

	public AuthController(AuthService authService, RefreshTokenService refreshTokenService,
			JwtService jwtService, UserRepository userRepository,
			@Value("${app.auth.cookie-secure:false}") boolean secureCookie) {
		this.authService = authService;
		this.refreshTokenService = refreshTokenService;
		this.jwtService = jwtService;
		this.userRepository = userRepository;
		this.secureCookie = secureCookie;
	}

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	public AuthResponse register(@Valid @RequestBody RegisterRequest request,
			HttpServletResponse response) {
		AuthResponse auth = authService.register(request);
		startSession(auth, response);
		return auth;
	}

	@PostMapping("/login")
	public AuthResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest,
			HttpServletResponse response) {
		AuthResponse auth = authService.login(request, httpRequest.getRemoteAddr());
		startSession(auth, response);
		return auth;
	}

	@PostMapping("/refresh")
	public AuthResponse refresh(
			@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
			HttpServletResponse response) {
		if (refreshToken == null || refreshToken.isBlank()) {
			throw new BadCredentialsException("Session expired, please sign in again");
		}

		RefreshTokenService.Rotated rotated = refreshTokenService.rotate(refreshToken);
		writeRefreshCookie(response, rotated.issued());

		return new AuthResponse(jwtService.issueToken(rotated.user()), UserResponse.from(rotated.user()));
	}

	@PostMapping("/logout")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
			HttpServletResponse response) {
		if (refreshToken != null) {
			refreshTokenService.revoke(refreshToken);
		}
		clearRefreshCookie(response);
	}

	@GetMapping("/me")
	public UserResponse me(@AuthenticationPrincipal UserPrincipal principal) {
		return authService.me(principal.id());
	}

	private void startSession(AuthResponse auth, HttpServletResponse response) {
		User user = userRepository.getReferenceById(auth.user().id());
		writeRefreshCookie(response, refreshTokenService.issue(user));
	}

	private void writeRefreshCookie(HttpServletResponse response, RefreshTokenService.Issued issued) {
		ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, issued.token())
				.httpOnly(true)
				.secure(secureCookie)
				.sameSite("Lax")
				.path(COOKIE_PATH)
				.maxAge(issued.ttl())
				.build();
		response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
	}

	private void clearRefreshCookie(HttpServletResponse response) {
		ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
				.httpOnly(true)
				.secure(secureCookie)
				.sameSite("Lax")
				.path(COOKIE_PATH)
				.maxAge(0)
				.build();
		response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
	}

}
