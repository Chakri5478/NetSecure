package com.netsecure.service;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.netsecure.entity.User;
import com.netsecure.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.Collections;

@Service
public class GoogleAuthService {

    private final UserRepository userRepository;
    private final GoogleIdTokenVerifier verifier;

    // The Client ID is public. It can be overridden with the GOOGLE_CLIENT_ID variable.
    public GoogleAuthService(
            UserRepository userRepository,
            @Value("${GOOGLE_CLIENT_ID:1009362227852-qm0dpngskeqmjm9iroo8cc49cepmo0n9.apps.googleusercontent.com}")
            String clientId) {

        this.userRepository = userRepository;
        this.verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance())
                .setAudience(Collections.singletonList(clientId))
                .build();
    }

    public User signIn(String credential) {

        if (credential == null || credential.isBlank()) {
            throw new IllegalArgumentException("Google credential is required.");
        }

        GoogleIdToken idToken;
        try {
            idToken = verifier.verify(credential);
        } catch (GeneralSecurityException | IOException e) {
            throw new IllegalArgumentException("Google sign-in could not be verified.");
        }

        if (idToken == null) {
            throw new IllegalArgumentException("Invalid Google sign-in.");
        }

        GoogleIdToken.Payload payload = idToken.getPayload();
        String email = payload.getEmail();

        if (email == null || !Boolean.TRUE.equals(payload.getEmailVerified())) {
            throw new IllegalArgumentException("Google account email is not verified.");
        }

        return userRepository.findByEmail(email).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);

            Object name = payload.get("name");
            user.setUsername(name != null ? name.toString() : email.split("@")[0]);

            // No password: this account signs in with Google
            return userRepository.save(user);
        });
    }
}
