package com.mentorplatform.backend.editor;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/sessions/{sessionId}/code")
@RequiredArgsConstructor
public class CodeSnapshotController {

    private final CodeSnapshotService service;

    @GetMapping
    public ResponseEntity<byte[]> load(Authentication auth, @PathVariable UUID sessionId) {
        byte[] data = service.load(UUID.fromString(auth.getName()), sessionId);
        if (data == null) return ResponseEntity.noContent().build();   // nothing saved yet
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM).body(data);
    }

    @PutMapping(consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<Void> save(Authentication auth, @PathVariable UUID sessionId,
                                     @RequestBody byte[] data) {
        service.save(UUID.fromString(auth.getName()), sessionId, data);
        return ResponseEntity.noContent().build();
    }
}