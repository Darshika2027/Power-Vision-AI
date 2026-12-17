package PowerVisionAI.backend.product;

import PowerVisionAI.backend.product.dto.ProductRequest;
import PowerVisionAI.backend.product.dto.ProductResponse;
import PowerVisionAI.backend.product.entity.Product;
import PowerVisionAI.backend.product.repository.ProductRepository;
import PowerVisionAI.backend.product.service.ProductService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceUnitTests {

    @Mock
    private ProductRepository repository;

    @InjectMocks
    private ProductService service;

    private ProductRequest request(String sku) {
        return new ProductRequest(
            "Test Product",
            sku,
            "Electrical",
            new BigDecimal("100.00"),
            new BigDecimal("150.00"),
            10,
            true,
            "box"
        );
    }

    @Test
    void createProductSuccessfully() {
        when(repository.existsBySkuIgnoreCase("TEST-001"))
            .thenReturn(false);

        when(repository.save(any(Product.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = service.create(request("TEST-001"));

        assertEquals("Test Product", response.name());
        assertEquals("TEST-001", response.sku());
        assertEquals("Electrical", response.category());
        assertEquals(10, response.stock());

        verify(repository).save(any(Product.class));
    }

    @Test
    void duplicateSkuShouldBeRejected() {
        when(repository.existsBySkuIgnoreCase("TEST-001"))
            .thenReturn(true);

        assertThrows(
            ResponseStatusException.class,
            () -> service.create(request("TEST-001"))
        );

        verify(repository, never()).save(any(Product.class));
    }

    @Test
    void getAllProductsSuccessfully() {
        when(repository.searchProducts("", null, null))
            .thenReturn(List.of());

        List<ProductResponse> result =
            service.getAll(null, "All Categories", null);

        assertNotNull(result);
        assertTrue(result.isEmpty());

        verify(repository).searchProducts("", null, null);
    }

    @Test
    void searchFiltersShouldBeTrimmed() {
        when(repository.searchProducts("wire", "Electrical", true))
            .thenReturn(List.of());

        service.getAll(" wire ", " Electrical ", true);

        verify(repository).searchProducts("wire", "Electrical", true);
    }

    @Test
    void getProductByIdWhenNotFoundShouldThrow() {
        when(repository.findById(999L))
            .thenReturn(Optional.empty());

        assertThrows(
            ResponseStatusException.class,
            () -> service.getById(999L)
        );
    }

    @Test
    void deleteProductSuccessfully() {
        Product product = new Product();
        when(repository.findById(1L))
            .thenReturn(Optional.of(product));

        service.delete(1L);

        verify(repository).delete(product);
    }

    @Test
    void updateProductSuccessfully() {
        Product product = new Product();
        product.setName("Old Product");
        product.setSku("OLD-001");

        when(repository.findById(1L))
            .thenReturn(Optional.of(product));

        when(repository.existsBySkuIgnoreCaseAndIdNot("NEW-001", 1L))
            .thenReturn(false);

        when(repository.save(any(Product.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response =
            service.update(1L, request("NEW-001"));

        assertEquals("NEW-001", response.sku());
        assertEquals("Test Product", response.name());
    }
}