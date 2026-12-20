package com.netsecure.controller;

import com.netsecure.dto.UserResponse;
import com.netsecure.entity.User;
import com.netsecure.service.GoogleAuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@CrossOrigin(
    origins = {
        "http://localhost:8080",
        "https://netsecure-chakri.duckdns.org"
    },
    allowCredentials = "true"
)
@RequestMapping("/api/auth")
public class GoogleAuthController {

    private final GoogleAuthService googleAuthService;

    public GoogleAuthController(GoogleAuthService googleAuthService) {
        this.googleAuthService = googleAuthService;
    }

    public record GoogleRequest(String credential) {}

    @PostMapping("/google")
    public ResponseEntity<?> google(
            @RequestBody GoogleRequest request,
            HttpServletRequest httpRequest) {

        try {
            User user = googleAuthService.signIn(
                    request == null ? null : request.credential());

            AuthSession.start(httpRequest, user.getId());

            return ResponseEntity.ok(new UserResponse(
                    user.getId(),
                    user.getUsername(),
                    user.getEmail(),
                    user.getRole()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(e.getMessage());
        }
    }
}
