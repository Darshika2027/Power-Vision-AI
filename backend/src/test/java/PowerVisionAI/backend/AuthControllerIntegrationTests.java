package PowerVisionAI.backend;

import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;
import PowerVisionAI.backend.service.JwtService;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;

import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;

import java.time.Instant;
import java.util.Date;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class AuthControllerIntegrationTests {

    private static final String TEST_USERNAME = "login_test_user";
    private static final String TEST_EMAIL = "login-test@example.com";
    private static final String TEST_PASSWORD = "TestPass123!";

    private static final String TEST_JWT_SECRET =
        "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=";

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> TEST_JWT_SECRET);
        registry.add("app.jwt.expiration-ms", () -> "900000");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private User testUser;

    @BeforeEach
    void createTestUser() {

        userRepository.findByUsernameIgnoreCase(TEST_USERNAME)
            .ifPresent(userRepository::delete);

        testUser = new User(
            "Login Test User",
            TEST_USERNAME,
            TEST_EMAIL,
            passwordEncoder.encode(TEST_PASSWORD)
        );

        testUser = userRepository.save(testUser);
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

        testUser.setEnabled(false);
        userRepository.save(testUser);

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

    @Test
    void shouldAllowProtectedEndpointWithValidToken() throws Exception {

        String token = jwtService.generateToken(testUser);

        mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value(TEST_USERNAME));
    }

    @Test
    void shouldRejectProtectedEndpointWithoutToken() throws Exception {

        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectInvalidToken() throws Exception {

        mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer invalid.jwt.token"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectExpiredToken() throws Exception {

        SecretKey key = Keys.hmacShaKeyFor(
            Decoders.BASE64.decode(TEST_JWT_SECRET)
        );

        Instant now = Instant.now();

        String expiredToken = Jwts.builder()
            .subject(TEST_USERNAME)
            .issuedAt(Date.from(now.minusSeconds(120)))
            .expiration(Date.from(now.minusSeconds(60)))
            .signWith(key)
            .compact();

        mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + expiredToken))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectTokenForDisabledUser() throws Exception {

        String token = jwtService.generateToken(testUser);

        testUser.setEnabled(false);
        userRepository.save(testUser);

        mockMvc.perform(get("/api/auth/me")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());
    }
}