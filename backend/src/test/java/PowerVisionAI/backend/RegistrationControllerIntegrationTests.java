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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class RegistrationControllerIntegrationTests {

    private static final String TEST_USERNAME = "register_test_user";
    private static final String TEST_EMAIL = "register-test@example.com";
    private static final String TEST_PASSWORD = "RegisterPass123!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanBeforeTest() {
        userRepository.findByEmailIgnoreCase(TEST_EMAIL)
            .ifPresent(userRepository::delete);
        userRepository.findByUsernameIgnoreCase(TEST_USERNAME)
            .ifPresent(userRepository::delete);
    }

    @AfterEach
    void cleanAfterTest() {
        userRepository.findByEmailIgnoreCase(TEST_EMAIL)
            .ifPresent(userRepository::delete);
        userRepository.findByUsernameIgnoreCase(TEST_USERNAME)
            .ifPresent(userRepository::delete);
    }

    private String validRequest() {
        return """
            {
              "fullName": "Registration Test User",
              "username": "register_test_user",
              "email": "register-test@example.com",
              "password": "RegisterPass123!"
            }
            """;
    }

    @Test
    void shouldRegisterNewUser() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest()))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.id").isNumber())
            .andExpect(jsonPath("$.fullName").value("Registration Test User"))
            .andExpect(jsonPath("$.username").value(TEST_USERNAME))
            .andExpect(jsonPath("$.email").value(TEST_EMAIL))
            .andExpect(jsonPath("$.enabled").value(true))
            .andExpect(jsonPath("$.password").doesNotExist())
            .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void shouldRejectDuplicateEmail() throws Exception {
        userRepository.save(new User(
            "Existing User",
            "existing_email_user",
            TEST_EMAIL,
            "not-a-real-password-hash"
        ));

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest()))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.message").value(
                "Email is already registered"
            ));
    }

    @Test
    void shouldRejectDuplicateUsername() throws Exception {
        userRepository.save(new User(
            "Existing User",
            TEST_USERNAME,
            "existing-user@example.com",
            "not-a-real-password-hash"
        ));

        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest()))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.message").value(
                "Username is already registered"
            ));
    }

    @Test
    void shouldRejectInvalidRegistrationData() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "fullName": "",
                      "username": "ab",
                      "email": "invalid-email",
                      "password": "123"
                    }
                    """))
            .andExpect(status().isBadRequest());
    }

    @Test
    void shouldAllowNewUserToLoginAfterRegistration() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(validRequest()))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "username": "register_test_user",
                      "password": "RegisterPass123!"
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.username").value(TEST_USERNAME))
            .andExpect(jsonPath("$.accessToken").isNotEmpty());
    }
}
