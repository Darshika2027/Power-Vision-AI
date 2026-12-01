package PowerVisionAI.backend.dto.auth;

public record RegistrationResponse(
    Long id,
    String fullName,
    String username,
    String email,
    boolean enabled
) {}