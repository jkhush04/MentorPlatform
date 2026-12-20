package com.mentorplatform.backend.editor;

import com.mentorplatform.backend.common.exception.ForbiddenException;
import com.mentorplatform.backend.security.JwtService;
import com.mentorplatform.backend.session.Session;
import com.mentorplatform.backend.session.SessionRepository;
import com.mentorplatform.backend.session.SessionStatus;
import lombok.RequiredArgsConstructor;
import org.hibernate.query.NativeQuery;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;
import java.util.UUID;

@Component
@RequiredArgsConstructor
public class EditorHandshakeInterceptor implements HandshakeInterceptor {


    private final JwtService jwtService;
    private final SessionRepository sessionRepository;


    @Override
    public boolean beforeHandshake(ServerHttpRequest request , ServerHttpResponse response, WebSocketHandler wsHandler , Map<String , Object> attributes){
         try {
             String token = UriComponentsBuilder.fromUri(request.getURI())
                     .build().getQueryParams().getFirst("token");

             if (token == null) {
                 response.setStatusCode(HttpStatus.UNAUTHORIZED);
                 return false;
             }


             UUID userId = UUID.fromString(jwtService.parse(token).getSubject());
             String path = request.getURI().getPath();
             UUID sessionId = UUID.fromString(path.substring(path.lastIndexOf('/') + 1));

             Session session = sessionRepository.findById(sessionId)
                     .orElseThrow(() -> new ForbiddenException("Session not found"));

             boolean isMentor = session.getMentor().getId().equals(userId);
             boolean isStudent = session.getStudent() != null
                     && session.getStudent().getId().equals(userId);
             if ((!isMentor && !isStudent) || session.getStatus() != SessionStatus.ACTIVE) {
                 response.setStatusCode(HttpStatus.FORBIDDEN);
                 return false;
             }

             attributes.put("sessionId", sessionId);
             attributes.put("userId", userId);
            return true;
         }catch(Exception e){
             response.setStatusCode(HttpStatus.UNAUTHORIZED);
             return false;
         }
    }

    @Override
    public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response,
                               WebSocketHandler wsHandler, Exception exception) {}
}

