package com.mentorplatform.backend.chat.dto;

import com.mentorplatform.backend.chat.ChatMessage;
import com.mentorplatform.backend.user.Role;

import java.util.UUID;

public record ChatMessageResponse(UUID id , UUID  senderId, String senderName, Role senderRole, String content , String createdAt) {

    public static ChatMessageResponse from(ChatMessage m) {
        return new ChatMessageResponse(
                m.getId(), m.getSender().getId(), m.getSender().getName(),
                m.getSender().getRole(), m.getContent(),
                m.getCreatedAt().toString());
    }
}
