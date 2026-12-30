package PowerVisionAI.backend.product;

import PowerVisionAI.backend.entity.Product;
import PowerVisionAI.backend.repository.ProductRepository;
import PowerVisionAI.backend.service.ProductService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ProductServiceTests {

    private ProductRepository repository;
    private ProductService service;

    @BeforeEach
    void setUp() {
        repository = mock(ProductRepository.class);
        service = new ProductService(repository);
    }

    private Product validProduct() {
        Product product = mock(Product.class);
        when(product.getName()).thenReturn("Test Product");
        when(product.getSku()).thenReturn("SKU-001");
        when(product.getBarcode()).thenReturn("123456789");
        when(product.getCategory()).thenReturn("Electrical");
        when(product.getCost()).thenReturn(new BigDecimal("100.00"));
        when(product.getSelling()).thenReturn(new BigDecimal("150.00"));
        when(product.getStock()).thenReturn(10);
        when(product.isActive()).thenReturn(true);
        return product;
    }

    @Test
    void shouldReturnAllProductsWhenSearchIsBlank() {
        when(repository.findAll()).thenReturn(List.of());

        assertTrue(service.getAll(" ").isEmpty());
        verify(repository).findAll();
    }

    @Test
    void shouldSearchProductsByNameSkuOrBarcode() {
        when(repository
            .findByNameContainingIgnoreCaseOrSkuContainingIgnoreCaseOrBarcodeContainingIgnoreCase(
                "wire", "wire", "wire"))
            .thenReturn(List.of());

        assertTrue(service.getAll("wire").isEmpty());

        verify(repository)
            .findByNameContainingIgnoreCaseOrSkuContainingIgnoreCaseOrBarcodeContainingIgnoreCase(
                "wire", "wire", "wire");
    }

    @Test
    void shouldFindProductById() {
        Product product = validProduct();
        when(repository.findById(1L)).thenReturn(Optional.of(product));

        assertSame(product, service.getById(1L));
    }

    @Test
    void shouldRejectUnknownProductId() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(PowerVisionAI.backend.service.ProductNotFoundException.class,
            () -> service.getById(999L));
    }

    @Test
    void shouldFindProductUsingSku() {
        Product product = validProduct();
        when(repository.findBySkuIgnoreCase("SKU-001"))
            .thenReturn(Optional.of(product));

        assertSame(product, service.lookup("SKU-001"));
    }

    @Test
    void shouldFindProductUsingBarcode() {
        Product product = validProduct();
        when(repository.findBySkuIgnoreCase("123456789"))
            .thenReturn(Optional.empty());
        when(repository.findByBarcode("123456789"))
            .thenReturn(Optional.of(product));

        assertSame(product, service.lookup("123456789"));
    }

    @Test
    void shouldRejectUnknownBarcodeOrSku() {
        when(repository.findBySkuIgnoreCase("UNKNOWN"))
            .thenReturn(Optional.empty());
        when(repository.findByBarcode("UNKNOWN"))
            .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class,
            () -> service.lookup("UNKNOWN"));
    }

    @Test
    void shouldCreateValidProduct() {
        Product product = validProduct();
        when(repository.findBySkuIgnoreCase("SKU-001"))
            .thenReturn(Optional.empty());
        when(repository.findByBarcode("123456789"))
            .thenReturn(Optional.empty());
        when(repository.save(any(Product.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        assertSame(product, service.create(product));
        verify(repository).save(product);
    }

    @Test
    void shouldRejectProductWithInvalidDetails() {
        Product product = validProduct();
        when(product.getName()).thenReturn(" ");

        assertThrows(IllegalArgumentException.class,
            () -> service.create(product));

        verify(repository, never()).save(any(Product.class));
    }

    @Test
    void shouldRejectDuplicateSku() {
        Product product = validProduct();
        Product existing = mock(Product.class);
        when(existing.getId()).thenReturn(10L);
        when(repository.findBySkuIgnoreCase("SKU-001"))
            .thenReturn(Optional.of(existing));

        assertThrows(IllegalArgumentException.class,
            () -> service.create(product));

        verify(repository, never()).save(any(Product.class));
    }

    @Test
    void shouldDeleteExistingProduct() {
        Product product = validProduct();
        when(repository.findById(1L)).thenReturn(Optional.of(product));

        service.delete(1L);

        verify(repository).delete(product);
    }
}
