package PowerVisionAI.backend.controller;

import PowerVisionAI.backend.dto.auth.LoginRequest;
import PowerVisionAI.backend.dto.auth.LoginResponse;
import PowerVisionAI.backend.service.UserLoginService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserLoginService userLoginService;

    public AuthController(UserLoginService userLoginService) {
        this.userLoginService = userLoginService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(
        @Valid @RequestBody LoginRequest request
    ) {
        try {
            LoginResponse response = userLoginService.login(
                request.username(),
                request.password()
            );

            return ResponseEntity.ok(response);

        } catch (BadCredentialsException exception) {

            return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(Map.of(
                    "message",
                    "Invalid username/email or password."
                ));
        }
    }
}