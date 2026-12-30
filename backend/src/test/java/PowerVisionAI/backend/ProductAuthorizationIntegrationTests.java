package PowerVisionAI.backend;

import PowerVisionAI.backend.entity.User;
import PowerVisionAI.backend.repository.UserRepository;
import PowerVisionAI.backend.service.JwtService;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class ProductAuthorizationIntegrationTests {

    private static final String USERNAME = "s204_auth_test_user";
    private static final String EMAIL = "s204-auth-test@example.com";
    private static final String JWT_SECRET =
        "MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=";

    @DynamicPropertySource
    static void jwtProperties(DynamicPropertyRegistry registry) {
        registry.add("app.jwt.secret", () -> JWT_SECRET);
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
    void setUp() {
        userRepository.findByUsernameIgnoreCase(USERNAME)
            .ifPresent(userRepository::delete);

        testUser = userRepository.save(new User(
            "S2-04 Authorization Test",
            USERNAME,
            EMAIL,
            passwordEncoder.encode("S204-TestPass123!")
        ));
    }

    @AfterEach
    void cleanUp() {
        userRepository.findByUsernameIgnoreCase(USERNAME)
            .ifPresent(userRepository::delete);
    }

    @Test
    void shouldRejectUnauthenticatedProductListRequest() throws Exception {
        mockMvc.perform(get("/api/products"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectUnauthenticatedProductByIdRequest() throws Exception {
        mockMvc.perform(get("/api/products/1"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectUnauthenticatedSupplierProductLookup() throws Exception {
        mockMvc.perform(get("/api/products/by-supplier/1"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectUnauthenticatedBarcodeLookup() throws Exception {
        mockMvc.perform(get("/api/products/by-barcode/123456789"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectUnauthenticatedProductCreation() throws Exception {
        mockMvc.perform(post("/api/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectUnauthenticatedProductUpdate() throws Exception {
        mockMvc.perform(put("/api/products/1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectUnauthenticatedProductDeletion() throws Exception {
        mockMvc.perform(delete("/api/products/1"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldRejectInvalidJwtForProductEndpoint() throws Exception {
        mockMvc.perform(get("/api/products")
                .header("Authorization", "Bearer invalid.jwt.token"))
            .andExpect(status().isUnauthorized());
    }

    @Test
    void shouldAllowAuthenticatedUserToAccessProductEndpoint() throws Exception {
        String token = jwtService.generateToken(testUser);

        mockMvc.perform(get("/api/products")
                .header("Authorization", "Bearer " + token))
            .andExpect(status().isOk());
    }
}
