package com.mentorplatform.backend.session;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SessionRepository extends JpaRepository<Session , UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Session> findByInviteCode(String inviteCode);

    boolean existsByInviteCode(String inviteCode);


    @Query("select s from Session s where s.mentor.id = :userId or s.student.id = :userId order by s.createdAt desc")
    List<Session> findAllForUser(@Param("userId") UUID userId);
}
