package com.netsecure.controller;

import com.netsecure.service.UserService;
import org.springframework.web.bind.annotation.*;
import com.netsecure.entity.User;

@RestController
@RequestMapping("/api/auth")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/register")
    public User register(@RequestBody User user) {

        return userService.registerUser(user);
    }



}