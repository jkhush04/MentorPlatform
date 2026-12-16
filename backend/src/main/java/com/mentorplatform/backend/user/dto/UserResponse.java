package com.mentorplatform.backend.user.dto;

import com.mentorplatform.backend.user.Role;
import com.mentorplatform.backend.user.User;

import java.util.UUID;

public record UserResponse (
        UUID id,
        String name,
        String email,
        Role role
){

    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
