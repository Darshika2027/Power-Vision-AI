package PowerVisionAI.backend.service;

import PowerVisionAI.backend.dto.auth.LoginResponse;
import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserLoginServiceUnitTests {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserLoginService service;

    private User createUser() {
        return new User(
            "Test User",
            "test_user",
            "test@example.com",
            "hashed-password"
        );
    }

    @Test
    void shouldLoginSuccessfully() {

        User user = createUser();

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
            "test_user", "test_user"
        )).thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
            "TestPass123!", "hashed-password"
        )).thenReturn(true);

        when(jwtService.generateToken(user)).thenReturn("test.jwt.token");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);

        LoginResponse response = service.login(
            "test_user", "TestPass123!"
        );

        assertEquals("test_user", response.username());
        assertEquals("test@example.com", response.email());
        assertEquals("test.jwt.token", response.accessToken());
        assertEquals("Bearer", response.tokenType());
        assertEquals(900L, response.expiresInSeconds());

        verify(jwtService).generateToken(user);
    }

    @Test
    void shouldRejectWrongPassword() {

        User user = createUser();

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
            "test_user", "test_user"
        )).thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
            "WrongPassword", "hashed-password"
        )).thenReturn(false);

        assertThrows(
            BadCredentialsException.class,
            () -> service.login("test_user", "WrongPassword")
        );

        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void shouldRejectUnknownUser() {

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
            "unknown", "unknown"
        )).thenReturn(Optional.empty());

        assertThrows(
            BadCredentialsException.class,
            () -> service.login("unknown", "TestPass123!")
        );
    }

    @Test
    void shouldRejectDisabledUser() {

        User user = createUser();
        user.setEnabled(false);

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
            "test_user", "test_user"
        )).thenReturn(Optional.of(user));

        assertThrows(
            BadCredentialsException.class,
            () -> service.login("test_user", "TestPass123!")
        );

        verify(passwordEncoder, never()).matches(any(), any());
    }

    @Test
    void shouldRejectBlankUsername() {

        assertThrows(
            BadCredentialsException.class,
            () -> service.login("", "TestPass123!")
        );

        verifyNoInteractions(userRepository);
    }

    @Test
    void shouldRejectBlankPassword() {

        assertThrows(
            BadCredentialsException.class,
            () -> service.login("test_user", "")
        );

        verifyNoInteractions(userRepository);
    }

    @Test
    void shouldLoginWithEmailCaseInsensitively() {

        User user = createUser();

        when(userRepository.findByUsernameIgnoreCaseOrEmailIgnoreCase(
            "TEST@EXAMPLE.COM", "TEST@EXAMPLE.COM"
        )).thenReturn(Optional.of(user));

        when(passwordEncoder.matches(
            "TestPass123!", "hashed-password"
        )).thenReturn(true);

        when(jwtService.generateToken(user)).thenReturn("test.jwt.token");
        when(jwtService.getExpirationSeconds()).thenReturn(900L);

        LoginResponse response = service.login(
            "TEST@EXAMPLE.COM", "TestPass123!"
        );

        assertEquals("test_user", response.username());
        assertNotNull(response.accessToken());
    }
}
