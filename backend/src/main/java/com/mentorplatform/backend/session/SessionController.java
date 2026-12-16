package com.mentorplatform.backend.session;


import com.mentorplatform.backend.session.dto.CreateSessionRequest;
import com.mentorplatform.backend.session.dto.JoinSessionRequest;
import com.mentorplatform.backend.session.dto.SessionResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionService sessionService;


    @PostMapping
    public ResponseEntity<SessionResponse> create( Authentication auth, @Valid @RequestBody CreateSessionRequest request){
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(sessionService.create(userId(auth), request));
    }


    @PostMapping("/join")
    public SessionResponse join( Authentication auth, @Valid @RequestBody JoinSessionRequest request){
        return sessionService.join(userId(auth), request);
    }

    @GetMapping
    public List<SessionResponse> myHistory(Authentication auth){
        return sessionService.listForUser(userId(auth));
    }


    @GetMapping("/{id}")
    public SessionResponse get(@PathVariable UUID id, Authentication auth) {
        return sessionService.get(userId(auth), id);
    }

    @PutMapping("/{id}/start")
    public SessionResponse start(@PathVariable UUID id, Authentication auth) {
        return sessionService.start(userId(auth), id);
    }

    @PutMapping("/{id}/end")
    public SessionResponse end(@PathVariable UUID id, Authentication auth) {
        return sessionService.end(userId(auth), id);
    }


    private UUID userId(Authentication auth) {
        return UUID.fromString(auth.getName());
    }


}
