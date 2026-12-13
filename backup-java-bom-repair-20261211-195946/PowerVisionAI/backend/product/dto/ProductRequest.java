package PowerVisionAI.backend.product.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record ProductRequest(

    @NotBlank
    @Size(max = 150)
    String name,

    @NotBlank
    @Size(max = 60)
    String sku,

    @NotBlank
    @Size(max = 80)
    String category,

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 10, fraction = 2)
    BigDecimal cost,

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 10, fraction = 2)
    BigDecimal selling,

    @NotNull
    @Min(0)
    Integer stock,

    Boolean active,

    @Size(max = 30)
    String icon
) {}
