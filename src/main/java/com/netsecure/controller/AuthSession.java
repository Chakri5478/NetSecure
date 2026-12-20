package com.netsecure.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

// Keeps track of who is signed in, using a server-side session
final class AuthSession {

    static final String USER_ID = "userId";

    private AuthSession() {}

    // Returns the signed-in user's id, or null if nobody is signed in
    static Long currentUserId(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null) {
            return null;
        }
        Object value = session.getAttribute(USER_ID);
        return value instanceof Long id ? id : null;
    }

    // Starts a fresh session after a successful sign-in
    static void start(HttpServletRequest request, Long userId) {
        HttpSession old = request.getSession(false);
        if (old != null) {
            old.invalidate();
        }
        HttpSession session = request.getSession(true);
        session.setMaxInactiveInterval(8 * 60 * 60);
        session.setAttribute(USER_ID, userId);
    }
}
