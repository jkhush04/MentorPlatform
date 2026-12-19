package com.mentorplatform.backend.editor;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "code_snapshots")
@Getter @Setter
@NoArgsConstructor
public class CodeSnapshot {

    @Id
    private UUID sessionId;          // one snapshot per session, so the session id is the key

    @Column(nullable = false)
    private byte[] data;             // stored as bytea in PostgreSQL

    @UpdateTimestamp
    @Column(nullable = false)
    private Instant updatedAt;
}
