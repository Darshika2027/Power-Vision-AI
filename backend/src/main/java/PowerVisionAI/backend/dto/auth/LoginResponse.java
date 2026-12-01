package PowerVisionAI.backend.dto.auth;

public record LoginResponse(
    Long id,
    String fullName,
    String username,
    String email,
    String accessToken,
    String tokenType,
    long expiresInSeconds
) {
}