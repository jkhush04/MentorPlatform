package com.mentorplatform.backend.session;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.Map;

@Component
@RequiredArgsConstructor
public class SessionStatusBroadcaster {

    private final SimpMessagingTemplate messagingTemplate;

    // runs only after the change is committed, so clients never refetch old data
    @TransactionalEventListener
    public void onSessionChanged(SessionChangedEvent event) {
        messagingTemplate.convertAndSend(
                "/topic/session/" + event.sessionId() + "/status",
                Map.of("change", event.change().name()));
    }
}