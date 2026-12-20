package com.mentorplatform.backend.editor;

import com.mentorplatform.backend.session.SessionEndedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class SessionEndedListener {

    private final EditorWebSocketHandler handler;


    @TransactionalEventListener
    public void onSessionEnded(SessionEndedEvent event){
        handler.closeRoom(event.sessionId());
    }
}
