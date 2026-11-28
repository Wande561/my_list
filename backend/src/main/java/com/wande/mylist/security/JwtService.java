package com.wande.mylist.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import javax.crypto.SecretKey;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.wande.mylist.user.User;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

	private static final Logger log = LoggerFactory.getLogger(JwtService.class);

	private final SecretKey key;
	private final Duration expiration;
	private final String issuer;

	public JwtService(@Value("${app.jwt.secret}") String secret,
			@Value("${app.jwt.expiration}") Duration expiration,
			@Value("${app.jwt.issuer}") String issuer) {
		this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
		this.expiration = expiration;
		this.issuer = issuer;
	}

	public String issueToken(User user) {
		Instant now = Instant.now();
		return Jwts.builder()
				.issuer(issuer)
				.subject(user.getId().toString())
				.claim("email", user.getEmail())
				.issuedAt(Date.from(now))
				.expiration(Date.from(now.plus(expiration)))
				.signWith(key)
				.compact();
	}

	public Optional<UUID> parseSubject(String token) {
		try {
			Claims claims = Jwts.parser()
					.verifyWith(key)
					.requireIssuer(issuer)
					.build()
					.parseSignedClaims(token)
					.getPayload();
			return Optional.of(UUID.fromString(claims.getSubject()));
		}
		catch (JwtException | IllegalArgumentException ex) {
			log.debug("Rejected JWT: {}", ex.getMessage());
			return Optional.empty();
		}
	}

}
