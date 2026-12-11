package com.wande.mylist.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.wande.mylist.user.User;

/**
 * Opaque refresh tokens: only a SHA-256 hash is stored, and every rotation
 * revokes the previous token.
 */
@Service
public class RefreshTokenService {

	private static final SecureRandom RANDOM = new SecureRandom();
	private static final int TOKEN_BYTES = 32;

	private final RefreshTokenRepository repository;
	private final Duration ttl;

	public RefreshTokenService(RefreshTokenRepository repository,
			@Value("${app.auth.refresh-token-ttl}") Duration ttl) {
		this.repository = repository;
		this.ttl = ttl;
	}

	@Transactional
	public Issued issue(User user) {
		String raw = randomToken();
		RefreshToken token = new RefreshToken(user, hash(raw), Instant.now().plus(ttl));
		repository.save(token);
		return new Issued(raw, ttl);
	}

	@Transactional
	public Rotated rotate(String raw) {
		RefreshToken token = repository.findByTokenHash(hash(raw))
				.filter(candidate -> candidate.isActive(Instant.now()))
				.orElseThrow(() -> new BadCredentialsException("Session expired, please sign in again"));

		token.revoke();
		return new Rotated(token.getUser(), issue(token.getUser()));
	}

	@Transactional
	public void revoke(String raw) {
		repository.findByTokenHash(hash(raw)).ifPresent(RefreshToken::revoke);
	}

	private static String randomToken() {
		byte[] bytes = new byte[TOKEN_BYTES];
		RANDOM.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private static String hash(String raw) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
		}
		catch (NoSuchAlgorithmException ex) {
			throw new IllegalStateException("SHA-256 is not available", ex);
		}
	}

	public record Issued(String token, Duration ttl) {
	}

	public record Rotated(User user, Issued issued) {
	}

}
