package PowerVisionAI.backend.repository;

import PowerVisionAI.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    Optional<Product> findBySkuIgnoreCase(String sku);
    Optional<Product> findByBarcode(String barcode);
    boolean existsBySkuIgnoreCase(String sku);
    boolean existsByBarcode(String barcode);
    List<Product> findByNameContainingIgnoreCaseOrSkuContainingIgnoreCaseOrBarcodeContainingIgnoreCase(
        String name, String sku, String barcode
    );
}
