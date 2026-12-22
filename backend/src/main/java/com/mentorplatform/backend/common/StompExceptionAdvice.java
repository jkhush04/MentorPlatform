package com.mentorplatform.backend.common;

import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.common.exception.ForbiddenException;
import com.mentorplatform.backend.common.exception.NotFoundException;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.web.bind.annotation.ControllerAdvice;

import java.util.Map;

@ControllerAdvice
public class StompExceptionAdvice {

    @MessageExceptionHandler({BadRequestException.class, ForbiddenException.class, NotFoundException.class})
    @SendToUser("/queue/errors")
    public Map<String, String> handle(RuntimeException ex) {
        return Map.of("message", ex.getMessage());
    }
}