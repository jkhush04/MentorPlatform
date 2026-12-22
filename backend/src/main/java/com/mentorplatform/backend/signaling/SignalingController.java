package com.mentorplatform.backend.signaling;

import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.session.Session;
import com.mentorplatform.backend.session.SessionService;
import com.mentorplatform.backend.session.SessionStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.security.Principal;
import java.util.Set;
import java.util.UUID;

@Controller
@RequiredArgsConstructor
public class SignalingController {

    private static final Set<String> ALLOWED_TYPES =
            Set.of("join", "present", "offer", "answer", "candidate");

    private final SessionService sessionService;
    private final SimpMessagingTemplate messagingTemplate;

    // client publishes to: /app/session/{sessionId}/signal
    @MessageMapping("/session/{sessionId}/signal")
    public void signal(@DestinationVariable String sessionId,
                       @Payload SignalMessage message,
                       Principal principal) {
        UUID userId = UUID.fromString(principal.getName());
        UUID sid = parse(sessionId);

        Session session = sessionService.requireParticipantAccess(userId, sid);
        if (session.getStatus() != SessionStatus.ACTIVE) {
            throw new BadRequestException("Session is not active");
        }
        if (message.type() == null || !ALLOWED_TYPES.contains(message.type())) {
            throw new BadRequestException("Unknown signal type");
        }

        messagingTemplate.convertAndSend(
                "/topic/session/" + sid + "/signal",
                new SignalEvent(userId.toString(), message.type(), message.instance(), message.data()));
    }

    private UUID parse(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid session id");
        }
    }
}