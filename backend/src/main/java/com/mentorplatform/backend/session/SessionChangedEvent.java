package com.mentorplatform.backend.session;

import java.util.UUID;

public record SessionChangedEvent(UUID sessionId , SessionChange change) {
}
