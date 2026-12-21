package com.mentorplatform.backend.chat;


import com.mentorplatform.backend.chat.dto.ChatMessageResponse;
import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.session.Session;
import com.mentorplatform.backend.session.SessionService;
import com.mentorplatform.backend.session.SessionStatus;
import com.mentorplatform.backend.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ChatService {
    private static final int MAX_LENGTH = 2000;
    private final SessionService sessionService;
    private final ChatMessageRepository repository;

    public ChatMessageResponse send(UUID userId,UUID sessionId, String content){
        Session session = sessionService.requireParticipantAccess(userId, sessionId);

        if(session.getStatus()!= SessionStatus.ACTIVE){
            throw new BadRequestException("CHat is only available while the session is active");

        }
        String text = content == null ? "" : content.trim();
        if (text.isEmpty()) throw new BadRequestException("Message cannot be empty");
        if (text.length() > MAX_LENGTH) throw new BadRequestException("Message is too long");



        User sender = session.getMentor().getId().equals(userId) ? session.getMentor() : session.getStudent();


        ChatMessage saved = repository.saveAndFlush(ChatMessage.builder().session(session).sender(sender).content(text).build());
        return ChatMessageResponse.from(saved);
    }


    public List<ChatMessageResponse> history(UUID userId, UUID sessionId){
        sessionService.requireParticipantAccess(userId, sessionId);
        List<ChatMessage> messages = repository.findBySessionIdOrderByCreatedAt(sessionId);
        return messages.stream().map(ChatMessageResponse::from).toList();
    }
}
