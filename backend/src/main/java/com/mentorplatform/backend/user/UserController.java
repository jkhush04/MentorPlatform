package com.mentorplatform.backend.user;

import com.mentorplatform.backend.common.exception.UnAuthorizedException;
import com.mentorplatform.backend.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;

    @RequestMapping("/me")
    public UserResponse me(Authentication authentication){
        UUID id= UUID.fromString(authentication.getName());
        return userRepository.findById(id).map(UserResponse::from).orElseThrow(()->
                new UnAuthorizedException("User not found"));

    }
}
