package com.wande.mylist.security;

import java.util.UUID;

import com.wande.mylist.user.User;

/**
 * The authenticated caller, exposed to controllers via {@code @AuthenticationPrincipal}.
 */
public record UserPrincipal(UUID id, String email, String displayName) {

	public static UserPrincipal from(User user) {
		return new UserPrincipal(user.getId(), user.getEmail(), user.getDisplayName());
	}

}
