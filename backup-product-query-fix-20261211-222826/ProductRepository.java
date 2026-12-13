package PowerVisionAI.backend.product.repository;

import PowerVisionAI.backend.product.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    boolean existsBySkuIgnoreCase(String sku);

    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);

    @Query("""
        SELECT p FROM Product p
        WHERE
        (:search IS NULL OR
            LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(p.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(p.category) LIKE LOWER(CONCAT('%', :search, '%')))
        AND (:category IS NULL OR p.category = :category)
        AND (:active IS NULL OR p.active = :active)
        ORDER BY p.id DESC
    """)
    List<Product> searchProducts(
        @Param("search") String search,
        @Param("category") String category,
        @Param("active") Boolean active
    );
}
