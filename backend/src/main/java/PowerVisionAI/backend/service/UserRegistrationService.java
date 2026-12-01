package PowerVisionAI.backend.service;

import PowerVisionAI.backend.dto.auth.RegistrationRequest;
import PowerVisionAI.backend.dto.auth.RegistrationResponse;
import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class UserRegistrationService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserRegistrationService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public RegistrationResponse register(RegistrationRequest request) {

        String fullName = request.fullName().trim();
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new IllegalArgumentException("Username is already registered");
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        String hashedPassword = passwordEncoder.encode(request.password());

        User user = new User(
            fullName,
            username,
            email,
            hashedPassword
        );

        User savedUser = userRepository.save(user);

        return new RegistrationResponse(
            savedUser.getId(),
            savedUser.getFullName(),
            savedUser.getUsername(),
            savedUser.getEmail(),
            savedUser.isEnabled()
        );
    }
}