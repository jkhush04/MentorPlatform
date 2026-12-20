package com.mentorplatform.backend.session;

import java.util.UUID;

public record SessionEndedEvent (UUID sessionId){
}
