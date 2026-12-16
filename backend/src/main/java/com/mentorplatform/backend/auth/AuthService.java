package com.mentorplatform.backend.auth;

import com.mentorplatform.backend.auth.dto.AuthResponse;
import com.mentorplatform.backend.auth.dto.LoginRequest;
import com.mentorplatform.backend.auth.dto.SignupRequest;
import com.mentorplatform.backend.common.exception.BadRequestException;
import com.mentorplatform.backend.common.exception.UnAuthorizedException;
import com.mentorplatform.backend.security.JwtService;
import com.mentorplatform.backend.user.User;
import com.mentorplatform.backend.user.UserRepository;
import com.mentorplatform.backend.user.dto.UserResponse;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;



@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public UserResponse signup(SignupRequest request){
        String email = request.email().trim().toLowerCase();

        if(userRepository.existsByEmail(email)){
            throw new BadRequestException("Email already registered");
        }

        User user = User.builder()
                .name(request.name().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(request.role())
                .build();
       return UserResponse.from(userRepository.save(user));
    }


    @Transactional
    public AuthResponse login(LoginRequest request){
        String email = request.email().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnAuthorizedException("Invalid email or password"));


        if(!passwordEncoder.matches(request.password(),user.getPasswordHash())){
            throw new UnAuthorizedException("Invalid email or password");
        }

         return new AuthResponse(jwtService.generateToken(user), UserResponse.from(user));
    }
}
