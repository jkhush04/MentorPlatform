package com.mentorplatform.backend.editor;

import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.session.Session;
import com.mentorplatform.backend.session.SessionService;
import com.mentorplatform.backend.session.SessionStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CodeSnapshotService {

    private static final int MAX_BYTES = 1_000_000;

    private final CodeSnapshotRepository repository;
    private final SessionService sessionService;

    // Allowed even after the session ended: that's how history is viewed
    @Transactional(readOnly = true)
    public byte[] load(UUID userId, UUID sessionId) {
        sessionService.requireParticipantAccess(userId, sessionId);
        return repository.findById(sessionId).map(CodeSnapshot::getData).orElse(null);
    }

    @Transactional
    public void save(UUID userId, UUID sessionId, byte[] data) {
        Session session = sessionService.requireParticipantAccess(userId, sessionId);
        if (session.getStatus() != SessionStatus.ACTIVE) {
            throw new BadRequestException("Session is not active");
        }
        if (data == null || data.length == 0) {
            throw new BadRequestException("Empty snapshot");
        }
        if (data.length > MAX_BYTES) {
            throw new BadRequestException("Snapshot too large");
        }

        CodeSnapshot snapshot = repository.findById(sessionId).orElseGet(() -> {
            CodeSnapshot s = new CodeSnapshot();
            s.setSessionId(sessionId);
            return s;
        });
        snapshot.setData(data);
        repository.save(snapshot);
    }
}