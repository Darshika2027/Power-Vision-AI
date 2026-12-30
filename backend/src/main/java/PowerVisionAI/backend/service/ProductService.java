package PowerVisionAI.backend.service;

import PowerVisionAI.backend.entity.Product;
import PowerVisionAI.backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    public List<Product> getAll(String search) {
        if (search == null || search.isBlank()) return repository.findAll();
        String value = search.trim();
        return repository
            .findByNameContainingIgnoreCaseOrSkuContainingIgnoreCaseOrBarcodeContainingIgnoreCase(
                value, value, value
            );
    }

    public Product getById(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new ProductNotFoundException("Product not found."));
    }

    public Product lookup(String code) {
        String value = code.trim();

        return repository.findBySkuIgnoreCase(value)
            .or(() -> repository.findByBarcode(value))
            .orElseThrow(() -> new IllegalArgumentException(
                "No product found for SKU or barcode: " + value
            ));
    }

    public Product create(Product product) {
        validate(product, null);
        clean(product);
        return repository.save(product);
    }

    public Product update(Long id, Product input) {
        Product product = getById(id);
        validate(input, id);

        product.setName(input.getName().trim());
        product.setSku(input.getSku().trim());
        product.setBarcode(cleanBarcode(input.getBarcode()));
        product.setCategory(input.getCategory().trim());
        product.setCost(input.getCost());
        product.setSelling(input.getSelling());
        product.setStock(input.getStock());
        product.setActive(input.isActive());
        product.setIcon(input.getIcon());

        return repository.save(product);
    }

    public void delete(Long id) {
        repository.delete(getById(id));
    }

    private void validate(Product p, Long currentId) {
        if (p.getName() == null || p.getName().isBlank()
            || p.getSku() == null || p.getSku().isBlank()
            || p.getCategory() == null || p.getCategory().isBlank()
            || p.getCost() == null || p.getSelling() == null
            || p.getStock() == null
            || p.getCost().signum() < 0
            || p.getSelling().signum() < 0
            || p.getStock() < 0) {
            throw new IllegalArgumentException("Invalid product details.");
        }

        repository.findBySkuIgnoreCase(p.getSku().trim())
            .filter(existing -> !existing.getId().equals(currentId))
            .ifPresent(existing -> {
                throw new IllegalArgumentException("SKU already exists.");
            });

        String barcode = cleanBarcode(p.getBarcode());
        if (barcode != null) {
            repository.findByBarcode(barcode)
                .filter(existing -> !existing.getId().equals(currentId))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("Barcode already exists.");
                });
        }
    }

    private String cleanBarcode(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private void clean(Product p) {
        p.setName(p.getName().trim());
        p.setSku(p.getSku().trim());
        p.setBarcode(cleanBarcode(p.getBarcode()));
        p.setCategory(p.getCategory().trim());
    }
}
