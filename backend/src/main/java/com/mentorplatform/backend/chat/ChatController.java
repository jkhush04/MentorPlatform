package com.mentorplatform.backend.chat;

import com.mentorplatform.backend.chat.dto.ChatMessageRequest;
import com.mentorplatform.backend.chat.dto.ChatMessageResponse;
import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.common.exception.ForbiddenException;
import com.mentorplatform.backend.common.exception.NotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Map;
import java.util.UUID;

@Controller
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;
    private final SimpMessagingTemplate messagingTemplate;

    // client publishes to: /app/session/{sessionId}/chat
    @MessageMapping("/session/{sessionId}/chat")
    public void send(@DestinationVariable String sessionId,
                     @Payload ChatMessageRequest request,
                     Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        UUID sid = parse(sessionId);

        ChatMessageResponse saved = chatService.send(userId, sid, request.content());
        messagingTemplate.convertAndSend("/topic/session/" + sid + "/chat", saved);
    }

    // errors go back to the sender only: /user/queue/errors
    @MessageExceptionHandler({BadRequestException.class, ForbiddenException.class, NotFoundException.class})
    @SendToUser("/queue/errors")
    public Map<String, String> handleError(RuntimeException ex) {
        return Map.of("message", ex.getMessage());
    }

    private UUID parse(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid session id");
        }
    }
}