package PowerVisionAI.backend;

import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerIntegrationTests {

    private static final String TEST_USERNAME = "login_test_user";
    private static final String TEST_EMAIL = "login-test@example.com";
    private static final String TEST_PASSWORD = "TestPass123!";

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add(
            "app.jwt.secret",
            () -> "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE="
        );
        registry.add("app.jwt.expiration-ms", () -> "900000");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void createTestUser() {

        userRepository.findByUsernameIgnoreCase(TEST_USERNAME)
            .ifPresent(userRepository::delete);

        User user = new User(
            "Login Test User",
            TEST_USERNAME,
            TEST_EMAIL,
            passwordEncoder.encode(TEST_PASSWORD)
        );

        userRepository.save(user);
    }

    @AfterEach
    void removeTestUser() {
        userRepository.findByUsernameIgnoreCase(TEST_USERNAME)
            .ifPresent(userRepository::delete);
    }

    @Test
    void shouldLoginWithUsernameAndReturnJwt() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "login_test_user",
                      "password": "TestPass123!"
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value(TEST_USERNAME))
            .andExpect(jsonPath("$.email").value(TEST_EMAIL))
            .andExpect(jsonPath("$.fullName").value("Login Test User"))
            .andExpect(jsonPath("$.accessToken").isNotEmpty())
            .andExpect(jsonPath("$.tokenType").value("Bearer"))
            .andExpect(jsonPath("$.expiresInSeconds").value(900))
            .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void shouldLoginWithEmail() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "login-test@example.com",
                      "password": "TestPass123!"
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value(TEST_EMAIL))
            .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }

    @Test
    void shouldRejectIncorrectPassword() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "login_test_user",
                      "password": "WrongPassword123!"
                    }
                    """))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.message").value(
                "Invalid username/email or password."
            ));
    }

    @Test
    void shouldRejectUnknownUsername() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "unknown_user",
                      "password": "TestPass123!"
                    }
                    """))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectDisabledUser() throws Exception {
        User user = userRepository
            .findByUsernameIgnoreCase(TEST_USERNAME)
            .orElseThrow();

        user.setEnabled(false);
        userRepository.save(user);

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "login_test_user",
                      "password": "TestPass123!"
                    }
                    """))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectBlankCredentials() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "",
                      "password": ""
                    }
                    """))
            .andExpect(status().isBadRequest());
    }
}