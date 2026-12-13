package PowerVisionAI.backend.product.service;

import PowerVisionAI.backend.product.dto.ProductRequest;
import PowerVisionAI.backend.product.dto.ProductResponse;
import PowerVisionAI.backend.product.entity.Product;
import PowerVisionAI.backend.product.repository.ProductRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAll(
        String search,
        String category,
        Boolean active
    ) {
        String cleanSearch =
            search == null || search.isBlank() ? null : search.trim();

        String cleanCategory =
            category == null || category.isBlank()
                || category.equalsIgnoreCase("All Categories")
                ? null : category.trim();

        return repository.searchProducts(
            cleanSearch,
            cleanCategory,
            active
        ).stream().map(ProductResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ProductResponse getById(Long id) {
        return ProductResponse.from(findProduct(id));
    }

    public ProductResponse create(ProductRequest request) {
        validateSku(request.getSku(), null);

        Product product = new Product();
        apply(product, request);

        return ProductResponse.from(repository.save(product));
    }

    public ProductResponse update(Long id, ProductRequest request) {
        Product product = findProduct(id);
        validateSku(request.getSku(), id);
        apply(product, request);

        return ProductResponse.from(repository.save(product));
    }

    public void delete(Long id) {
        Product product = findProduct(id);
        repository.delete(product);
    }

    private Product findProduct(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Product not found."
            ));
    }

    private void validateSku(String sku, Long id) {
        boolean exists = id == null
            ? repository.existsBySkuIgnoreCase(sku)
            : repository.existsBySkuIgnoreCaseAndIdNot(sku, id);

        if (exists) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A product with this SKU already exists."
            );
        }
    }

    private void apply(Product product, ProductRequest request) {
        product.setName(request.name().trim());
        product.setSku(request.sku().trim());
        product.setCategory(request.category().trim());
        product.setCost(request.cost());
        product.setSelling(request.selling());
        product.setStock(request.stock());
        product.setActive(request.active() == null || request.active());
        product.setIcon(request.icon());
    }
}
