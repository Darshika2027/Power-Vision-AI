package PowerVisionAI.backend.service;

import PowerVisionAI.backend.dto.auth.LoginResponse;
import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserLoginService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserLoginService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(String usernameOrEmail, String rawPassword) {

        if (usernameOrEmail == null || usernameOrEmail.isBlank()
                || rawPassword == null || rawPassword.isBlank()) {
            throw new BadCredentialsException(
                "Invalid username/email or password."
            );
        }

        String identifier = usernameOrEmail.trim();

        User user = userRepository
            .findByUsernameIgnoreCaseOrEmailIgnoreCase(identifier, identifier)
            .orElseThrow(() -> new BadCredentialsException(
                "Invalid username/email or password."
            ));

        if (!user.isEnabled() || !passwordEncoder.matches(
                rawPassword,
                user.getPasswordHash()
        )) {
            throw new BadCredentialsException(
                "Invalid username/email or password."
            );
        }

        String accessToken = jwtService.generateToken(user);

        return new LoginResponse(
            user.getId(),
            user.getFullName(),
            user.getUsername(),
            user.getEmail(),
            accessToken,
            "Bearer",
            jwtService.getExpirationSeconds()
        );
    }
}