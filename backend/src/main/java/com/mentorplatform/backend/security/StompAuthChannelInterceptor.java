package com.mentorplatform.backend.security;

import com.mentorplatform.backend.session.SessionService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessagingException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.security.Principal;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@RequiredArgsConstructor
public class StompAuthChannelInterceptor implements ChannelInterceptor {

    private static final Pattern SESSION_TOPIC =
            Pattern.compile("^/topic/session/([0-9a-fA-F-]{36})/(chat|signal|status)$");

    private final JwtService jwtService;
    private final SessionService sessionService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor =
                MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) return message;

        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            authenticate(accessor);
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            authorizeSubscription(accessor);
        }
        return message;
    }

    private void authenticate(StompHeaderAccessor accessor) {
        String header = accessor.getFirstNativeHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            throw new MessagingException("Missing token");
        }
        try {
            Claims claims = jwtService.parse(header.substring(7));
            var auth = new UsernamePasswordAuthenticationToken(
                    claims.getSubject(), null,
                    List.of(new SimpleGrantedAuthority("ROLE_" + claims.get("role", String.class))));
            accessor.setUser(auth);    // becomes the Principal for every later frame on this connection
        } catch (JwtException | IllegalArgumentException e) {
            throw new MessagingException("Invalid token");
        }
    }

    private void authorizeSubscription(StompHeaderAccessor accessor) {
        Principal user = accessor.getUser();
        if (user == null) throw new MessagingException("Not authenticated");

        String destination = accessor.getDestination();
        if (destination == null) throw new MessagingException("Missing destination");

        // allow: this user's own error queue
        if (destination.equals("/user/queue/errors")) return;

        // allow: a session's chat topic, only for its participants
        Matcher m = SESSION_TOPIC.matcher(destination);
        if (m.matches()) {
            // throws ForbiddenException / NotFoundException if the user isn't a participant
            sessionService.requireParticipantAccess(
                    UUID.fromString(user.getName()), UUID.fromString(m.group(1)));
            return;
        }

        throw new MessagingException("Subscription not allowed");   // everything else is denied
    }
}