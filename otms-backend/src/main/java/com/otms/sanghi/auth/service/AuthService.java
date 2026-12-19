package com.otms.sanghi.auth.service;

import com.otms.sanghi.auth.dto.LoginRequest;
import com.otms.sanghi.auth.dto.LoginResponse;
import com.otms.sanghi.security.JwtService;
import com.otms.sanghi.security.OtmsPrincipal;
import com.otms.sanghi.user.dto.UserResponse;
import com.otms.sanghi.user.mapper.UserMapper;
import com.otms.sanghi.user.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.List;


@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

        private final AuthenticationManager authenticationManager;

        private final JwtService jwtService;

        private final UserRepository userRepository;

        private final UserMapper userMapper;

        public LoginResponse login(LoginRequest request) {

                String username = request.username()
                                .trim()
                                .toLowerCase(Locale.ROOT);

                if (request.password()
                                .getBytes(StandardCharsets.UTF_8).length > 72) {

                        throw new BadCredentialsException(
                                        "Invalid credentials");
                }

                var authentication = authenticationManager.authenticate(
                                new UsernamePasswordAuthenticationToken(
                                                username,
                                                request.password()));

                OtmsPrincipal userDetails = (OtmsPrincipal) authentication.getPrincipal();

                var user = userRepository
                                .findByUsername(userDetails.getUsername())
                                .orElseThrow(() -> new BadCredentialsException(
                                                "Invalid credentials"));

                if (!user.isActive() || !user.getCredentialVersion().equals(userDetails.getCredentialVersion())) {

                        throw new BadCredentialsException(
                                        "Invalid credentials");
                }

                String token = jwtService.generateToken(userDetails);

                return new LoginResponse(
                                token,
                                "Bearer",
                                jwtService.getExpirationSeconds(),
                                userMapper.toResponse(user));
        }

        public UserResponse getCurrentUser(String username) {

                var user = userRepository
                                .findByUsername(username)
                                .orElseThrow(() -> new BadCredentialsException(
                                                "Invalid credentials"));

                if (!user.isActive()) {

                        throw new BadCredentialsException(
                                        "Invalid credentials");
                }

                return userMapper.toResponse(user);
        }

        @Transactional(readOnly = true)
        public List<String> getActiveUsernames() {
                return userRepository.findActiveUsernames();
        }
}
