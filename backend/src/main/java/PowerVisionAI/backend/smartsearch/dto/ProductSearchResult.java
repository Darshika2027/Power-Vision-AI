package PowerVisionAI.backend.smartsearch.dto;

import java.math.BigDecimal;

public record ProductSearchResult(
    Long id,
    String name,
    String sku,
    String barcode,
    String category,
    BigDecimal selling,
    Integer stock,
    String matchType,
    double relevanceScore
) {}
