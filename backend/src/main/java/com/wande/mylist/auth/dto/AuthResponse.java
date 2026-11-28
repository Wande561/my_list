package com.wande.mylist.auth.dto;

import com.wande.mylist.user.UserResponse;

public record AuthResponse(String token, UserResponse user) {
}
