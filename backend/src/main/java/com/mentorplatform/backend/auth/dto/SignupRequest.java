package com.mentorplatform.backend.auth.dto;

import com.mentorplatform.backend.user.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SignupRequest (
        @NotBlank(message = "Name is required")
        String name,
        @NotBlank(message = "Email is required")
        String email,

        @Size(min=8, message = "Password must be at least 8 characters long")
        String password,

        @NotNull(message = "Role is required")
        Role role
) {}
