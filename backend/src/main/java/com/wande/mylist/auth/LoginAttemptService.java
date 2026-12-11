package com.wande.mylist.auth;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.wande.mylist.error.TooManyRequestsException;

/**
 * In-memory failed-login throttle. Good enough for a single-instance personal
 * deployment; swap for Redis if the API is ever scaled out.
 */
@Service
public class LoginAttemptService {

	private static final int MAX_ATTEMPTS = 5;
	private static final Duration WINDOW = Duration.ofMinutes(15);

	private final Map<String, Deque<Instant>> attempts = new ConcurrentHashMap<>();

	public void checkAllowed(String key) {
		Deque<Instant> recent = attempts.get(key);
		if (recent == null) {
			return;
		}
		synchronized (recent) {
			prune(recent);
			if (recent.size() >= MAX_ATTEMPTS) {
				throw new TooManyRequestsException(
						"Too many failed sign-in attempts. Try again in 15 minutes.");
			}
		}
	}

	public void recordFailure(String key) {
		Deque<Instant> recent = attempts.computeIfAbsent(key, ignored -> new ArrayDeque<>());
		synchronized (recent) {
			prune(recent);
			recent.addLast(Instant.now());
		}
	}

	public void clear(String key) {
		attempts.remove(key);
	}

	private static void prune(Deque<Instant> recent) {
		Instant cutoff = Instant.now().minus(WINDOW);
		while (!recent.isEmpty() && recent.peekFirst().isBefore(cutoff)) {
			recent.pollFirst();
		}
	}

}
