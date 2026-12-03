package PowerVisionAI.backend.controller;

import PowerVisionAI.backend.dto.auth.LoginRequest;
import PowerVisionAI.backend.dto.auth.LoginResponse;
import PowerVisionAI.backend.dto.auth.RegistrationRequest;
import PowerVisionAI.backend.dto.auth.RegistrationResponse;
import PowerVisionAI.backend.service.UserLoginService;
import PowerVisionAI.backend.service.UserRegistrationService;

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
    private final UserRegistrationService userRegistrationService;

    public AuthController(
        UserLoginService userLoginService,
        UserRegistrationService userRegistrationService
    ) {
        this.userLoginService = userLoginService;
        this.userRegistrationService = userRegistrationService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(
        @Valid @RequestBody RegistrationRequest request
    ) {
        try {
            RegistrationResponse response =
                userRegistrationService.register(request);

            return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);

        } catch (IllegalArgumentException exception) {
            return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("message", exception.getMessage()));
        }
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
