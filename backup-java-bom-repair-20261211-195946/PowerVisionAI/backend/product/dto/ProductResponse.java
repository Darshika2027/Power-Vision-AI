package PowerVisionAI.backend.product.dto;

import PowerVisionAI.backend.product.entity.Product;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProductResponse(
    Long id,
    String name,
    String sku,
    String category,
    BigDecimal cost,
    BigDecimal selling,
    Integer stock,
    boolean active,
    String icon,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static ProductResponse from(Product p) {
        return new ProductResponse(
            p.getId(),
            p.getName(),
            p.getSku(),
            p.getCategory(),
            p.getCost(),
            p.getSelling(),
            p.getStock(),
            p.isActive(),
            p.getIcon(),
            p.getCreatedAt(),
            p.getUpdatedAt()
        );
    }
}
