package com.mentorplatform.backend.editor;

import com.mentorplatform.backend.session.SessionChange;
import com.mentorplatform.backend.session.SessionChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
@RequiredArgsConstructor
public class SessionEndedListener {

    private final EditorWebSocketHandler handler;


    @TransactionalEventListener
    public void onSessionChanged(SessionChangedEvent event) {
        if (event.change() == SessionChange.ENDED) {
            handler.closeRoom(event.sessionId());
        }
    }
}
