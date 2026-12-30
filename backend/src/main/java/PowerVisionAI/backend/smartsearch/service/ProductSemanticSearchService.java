package PowerVisionAI.backend.smartsearch.service;

import PowerVisionAI.backend.entity.Product;
import PowerVisionAI.backend.repository.ProductRepository;
import PowerVisionAI.backend.smartsearch.dto.ProductSearchResult;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProductSemanticSearchService {

    private final ProductRepository productRepository;

    public ProductSemanticSearchService(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductSearchResult> search(String rawQuery) {
        if (rawQuery == null || rawQuery.isBlank()) {
            throw new IllegalArgumentException("Search query is required.");
        }

        String query = normalize(rawQuery);

        if (query.length() > 150) {
            throw new IllegalArgumentException("Search query must not exceed 150 characters.");
        }

        // Exact SKU and barcode matching always takes priority.
        Optional<Product> exactSku =
            productRepository.findBySkuIgnoreCase(rawQuery.trim())
                .filter(Product::isActive);

        if (exactSku.isPresent()) {
            return List.of(toResult(exactSku.get(), "EXACT_SKU", 100.0));
        }

        Optional<Product> exactBarcode =
            productRepository.findByBarcode(rawQuery.trim())
                .filter(Product::isActive);

        if (exactBarcode.isPresent()) {
            return List.of(toResult(exactBarcode.get(), "EXACT_BARCODE", 100.0));
        }

        Set<String> queryTokens = tokens(query);

        return productRepository.findAll().stream()
            .filter(Product::isActive)
            .map(product -> rank(product, query, queryTokens))
            .filter(Objects::nonNull)
            .sorted(
                Comparator.comparingDouble(ProductSearchResult::relevanceScore)
                    .reversed()
                    .thenComparing(ProductSearchResult::name,
                        String.CASE_INSENSITIVE_ORDER)
            )
            .limit(20)
            .toList();
    }

    private ProductSearchResult rank(
        Product product,
        String query,
        Set<String> queryTokens
    ) {
        String name = normalize(product.getName());
        String category = normalize(product.getCategory());
        String sku = normalize(product.getSku());
        String barcode = normalize(product.getBarcode());

        double score = 0.0;
        String matchType = "KEYWORD";

        if (name.equals(query)) {
            score += 95;
            matchType = "EXACT_NAME";
        } else if (name.contains(query)) {
            score += 75;
            matchType = "NAME";
        } else if (category.equals(query)) {
            score += 65;
            matchType = "CATEGORY";
        } else if (category.contains(query)) {
            score += 45;
            matchType = "CATEGORY";
        }

        Set<String> nameTokens = tokens(name);
        Set<String> categoryTokens = tokens(category);
        Set<String> skuTokens = tokens(sku);
        Set<String> barcodeTokens = tokens(barcode);

        for (String token : queryTokens) {
            if (nameTokens.contains(token)) {
                score += 15;
                matchType = "NAME_KEYWORD";
            } else if (categoryTokens.contains(token)) {
                score += 8;
                if ("KEYWORD".equals(matchType)) matchType = "CATEGORY_KEYWORD";
            } else if (skuTokens.contains(token) || barcodeTokens.contains(token)) {
                score += 5;
            } else if (name.contains(token)) {
                score += 7;
                matchType = "NAME_PARTIAL";
            } else if (category.contains(token)) {
                score += 4;
            }
        }

        if (score <= 0) {
            return null;
        }

        double maximum = Math.min(100.0, score);
        return toResult(product, matchType, maximum);
    }

    private ProductSearchResult toResult(
        Product product,
        String matchType,
        double score
    ) {
        return new ProductSearchResult(
            product.getId(),
            product.getName(),
            product.getSku(),
            product.getBarcode(),
            product.getCategory(),
            product.getSelling(),
            product.getStock(),
            matchType,
            score
        );
    }

    private String normalize(String value) {
        if (value == null) return "";

        return Normalizer.normalize(value, Normalizer.Form.NFKC)
            .toLowerCase(Locale.ROOT)
            .replaceAll("[^\\p{L}\\p{N}\\s-]", " ")
            .replaceAll("\\s+", " ")
            .trim();
    }

    private Set<String> tokens(String value) {
        if (value == null || value.isBlank()) return Set.of();

        return Arrays.stream(value.split("[\\s-]+"))
            .filter(token -> token.length() > 1)
            .collect(Collectors.toCollection(LinkedHashSet::new));
    }
}
