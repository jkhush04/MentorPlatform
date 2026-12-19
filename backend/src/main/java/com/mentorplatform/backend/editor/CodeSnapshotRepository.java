package com.mentorplatform.backend.editor;

import com.mentorplatform.backend.editor.CodeSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface CodeSnapshotRepository extends JpaRepository<CodeSnapshot, UUID> {}