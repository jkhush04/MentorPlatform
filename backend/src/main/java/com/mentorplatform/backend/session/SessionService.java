package com.mentorplatform.backend.session;


import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.common.exception.ForbiddenException;
import com.mentorplatform.backend.common.exception.NotFoundException;
import com.mentorplatform.backend.session.dto.CreateSessionRequest;
import com.mentorplatform.backend.session.dto.JoinSessionRequest;
import com.mentorplatform.backend.session.dto.SessionResponse;
import com.mentorplatform.backend.user.Role;
import com.mentorplatform.backend.user.User;
import com.mentorplatform.backend.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class SessionService {

    private final SessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher events;


    @Transactional
    public SessionResponse create(UUID mentorId, CreateSessionRequest request){
        User mentor = findUser(mentorId);


        if (mentor.getRole() != Role.MENTOR) {
            throw new ForbiddenException("Only mentors can create sessions");
        }

        Session session = Session.builder()
                .mentor(mentor)
                .title(request.title().trim())
                .inviteCode(generateUniqueCode())
                .status(SessionStatus.CREATED)
                .build();

        return SessionResponse.from(sessionRepository.save(session));
    }

    @Transactional
    public SessionResponse join(UUID studentId, JoinSessionRequest request){

        User student = findUser(studentId);
        if (student.getRole() != Role.STUDENT) {
            throw new ForbiddenException("Only mentors can create sessions");
        }

        Session session = sessionRepository.findByInviteCode(request.inviteCode()).orElseThrow(() -> new NotFoundException("Session not found"));

        if(session.getStatus() == SessionStatus.ENDED){
            throw new BadRequestException("This session has already ended.");
        }

        if(session.getStudent()!=null){
            if(session.getStudent().getId().equals(studentId)){
               return SessionResponse.from(session);
            }
            throw new BadRequestException("This session already has a student.");
        }
        session.setStudent(findUser(studentId));
        events.publishEvent(new SessionChangedEvent(session.getId(), SessionChange.JOINED));
        return SessionResponse.from(session);

    }

    @Transactional(readOnly = true)
    public SessionResponse get(UUID userId, UUID sessionId){
        Session session = findSession(sessionId);
        requireParticipant(session, userId);
        return SessionResponse.from(session);
    }


    @Transactional(readOnly = true)
    public List<SessionResponse> listForUser(UUID userId) {
        return sessionRepository.findAllForUser(userId).stream()
                .map(SessionResponse::from).toList();
    }

    @Transactional
    public SessionResponse start(UUID userId, UUID  sessionId){
          Session session= findSession(sessionId);

        if (!session.getMentor().getId().equals(userId)) {
            throw new ForbiddenException("Only the mentor can start the session");
        }

        if(session.getStatus() != SessionStatus.CREATED){
            throw new BadRequestException("Session cannot be started from status " + session.getStatus());
        }

        if(session.getStudent() == null){
             throw new BadRequestException("A student has not joined yet.");
        }

        session.setStatus(SessionStatus.ACTIVE);
        session.setStartedAt(Instant.now());
        events.publishEvent(new SessionChangedEvent(session.getId(), SessionChange.STARTED));
        return SessionResponse.from(session);
    }

@Transactional
    public SessionResponse end(UUID userId, UUID  sessionId){
          Session session= findSession(sessionId);
          //requireParticipant(session, userId);

    if (!session.getMentor().getId().equals(userId)) {
        throw new ForbiddenException("Only the mentor can end the session");
    }

        if(session.getStatus() == SessionStatus.ENDED){
            throw new BadRequestException("Session has already ended.");
        }

        session.setStatus(SessionStatus.ENDED);
        session.setEndedAt(Instant.now());
        events.publishEvent(new SessionChangedEvent(session.getId(), SessionChange.ENDED));
        return SessionResponse.from(session);
    }


    private User findUser(UUID  userId){
        return userRepository.findById(userId).orElseThrow(() -> new NotFoundException("User not found"));
    }

    private String generateUniqueCode(){
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private Session findSession(UUID sessionId){
        return sessionRepository.findById(sessionId).orElseThrow(() -> new NotFoundException("Session not found"));
    }

    public Session requireParticipantAccess(UUID userId, UUID sessionId) {
        Session session = findSession(sessionId);
        requireParticipant(session, userId);
        return session;
    }

    private void requireParticipant(Session session, UUID userId) {
        boolean isMentor = session.getMentor().getId().equals(userId);
        boolean isStudent = session.getStudent() != null && session.getStudent().getId().equals(userId);
        if (!isMentor && !isStudent) {
            throw new ForbiddenException("You are not a participant of this session");
        }
    }

}
