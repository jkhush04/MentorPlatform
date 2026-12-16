package com.mentorplatform.backend.auth.dto;

import com.mentorplatform.backend.user.dto.UserResponse;

public record AuthResponse (String token, UserResponse user){
}
