package PowerVisionAI.backend.controller;

import org.springframework.security.core.Authentication;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthenticatedUserController {

    @GetMapping("/me")
    public Map<String, String> getCurrentUser(
        Authentication authentication
    ) {
        return Map.of(
            "username",
            authentication.getName()
        );
    }
}