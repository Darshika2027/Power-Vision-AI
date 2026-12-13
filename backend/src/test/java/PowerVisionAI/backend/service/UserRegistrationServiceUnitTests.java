package PowerVisionAI.backend.service;

import PowerVisionAI.backend.dto.auth.RegistrationRequest;
import PowerVisionAI.backend.dto.auth.RegistrationResponse;
import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserRegistrationServiceUnitTests {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private UserRegistrationService service;

    private RegistrationRequest validRequest() {
        return new RegistrationRequest(
            "Test User",
            "test_user",
            "TEST@example.com",
            "TestPass123!"
        );
    }

    @Test
    void shouldRegisterNewUser() {

        when(userRepository.existsByUsernameIgnoreCase("test_user"))
            .thenReturn(false);

        when(userRepository.existsByEmailIgnoreCase("test@example.com"))
            .thenReturn(false);

        when(passwordEncoder.encode("TestPass123!"))
            .thenReturn("hashed-password");

        when(userRepository.save(any(User.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        RegistrationResponse response = service.register(validRequest());

        assertEquals("Test User", response.fullName());
        assertEquals("test_user", response.username());
        assertEquals("test@example.com", response.email());
        assertTrue(response.enabled());

        verify(userRepository).save(any(User.class));
        verify(passwordEncoder).encode("TestPass123!");
    }

    @Test
    void shouldRejectDuplicateUsername() {

        when(userRepository.existsByUsernameIgnoreCase("test_user"))
            .thenReturn(true);

        assertThrows(
            IllegalArgumentException.class,
            () -> service.register(validRequest())
        );

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void shouldRejectDuplicateEmail() {

        when(userRepository.existsByUsernameIgnoreCase("test_user"))
            .thenReturn(false);

        when(userRepository.existsByEmailIgnoreCase("test@example.com"))
            .thenReturn(true);

        assertThrows(
            IllegalArgumentException.class,
            () -> service.register(validRequest())
        );

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void shouldEncodePasswordBeforeSaving() {

        when(userRepository.existsByUsernameIgnoreCase("test_user"))
            .thenReturn(false);

        when(userRepository.existsByEmailIgnoreCase("test@example.com"))
            .thenReturn(false);

        when(passwordEncoder.encode("TestPass123!"))
            .thenReturn("secure-hash");

        when(userRepository.save(any(User.class)))
            .thenAnswer(invocation -> {
                User user = invocation.getArgument(0);
                assertEquals("secure-hash", user.getPasswordHash());
                return user;
            });

        service.register(validRequest());

        verify(passwordEncoder).encode("TestPass123!");
    }
}
