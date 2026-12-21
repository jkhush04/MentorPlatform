package com.mentorplatform.backend.chat;


import com.mentorplatform.backend.chat.dto.ChatMessageResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/sessions/{sessionId}/messages")
public class ChatHistoryController {

    private final ChatService chatService;

    @GetMapping
    public List<ChatMessageResponse> history(Authentication auth, @PathVariable UUID sessionId) {
        return chatService.history(UUID.fromString(auth.getName()), sessionId);
    }
}


