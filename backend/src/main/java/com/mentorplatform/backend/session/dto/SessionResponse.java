package com.mentorplatform.backend.session.dto;
import com.mentorplatform.backend.session.Session;
import com.mentorplatform.backend.session.SessionStatus;
import com.mentorplatform.backend.user.dto.UserResponse;

import java.time.Instant;
import java.util.UUID;

public record SessionResponse(UUID id, String title, String inviteCode, SessionStatus status, UserResponse mentor, UserResponse student , Instant createdAt, Instant startedAt , Instant endedAt)
{
    public static SessionResponse from(Session s) {
        return new SessionResponse(
                s.getId(), s.getTitle(), s.getInviteCode(), s.getStatus(),
                UserResponse.from(s.getMentor()),
                s.getStudent() == null ? null : UserResponse.from(s.getStudent()),
                s.getCreatedAt(), s.getStartedAt(), s.getEndedAt());
    }
}
