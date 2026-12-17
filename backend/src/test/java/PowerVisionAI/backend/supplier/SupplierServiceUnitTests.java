package PowerVisionAI.backend.supplier;

import PowerVisionAI.backend.supplier.dto.SupplierRequest;
import PowerVisionAI.backend.supplier.dto.SupplierResponse;
import PowerVisionAI.backend.supplier.entity.Supplier;
import PowerVisionAI.backend.supplier.repository.SupplierRepository;
import PowerVisionAI.backend.supplier.service.SupplierService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SupplierServiceUnitTests {

    @Mock
    private SupplierRepository repository;

    @InjectMocks
    private SupplierService service;

    private SupplierRequest request() {
        SupplierRequest request = new SupplierRequest();
        request.setName("Test Supplier");
        request.setLocation("Colombo");
        request.setTelephone("0771234567");
        request.setEmail("supplier@example.com");
        request.setAddress("Colombo, Sri Lanka");
        request.setProducts(5);
        request.setStatus("Active");
        return request;
    }

    @Test
    void createSupplierSuccessfully() {
        when(repository.save(any(Supplier.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        SupplierResponse response = service.create(request());

        assertEquals("Test Supplier", response.getName());
        assertEquals("Colombo", response.getLocation());
        assertEquals("Active", response.getStatus());

        verify(repository).save(any(Supplier.class));
    }

    @Test
    void getAllSuppliersSuccessfully() {
        when(repository.searchSuppliers("", null))
            .thenReturn(List.of());

        List<SupplierResponse> result =
            service.getAll(null, "All Status");

        assertNotNull(result);
        assertTrue(result.isEmpty());

        verify(repository).searchSuppliers("", null);
    }

    @Test
    void searchFiltersShouldBeTrimmed() {
        when(repository.searchSuppliers("abc", "Active"))
            .thenReturn(List.of());

        service.getAll(" abc ", " Active ");

        verify(repository).searchSuppliers("abc", "Active");
    }

    @Test
    void getSupplierByIdWhenNotFoundShouldThrow() {
        when(repository.findById(999L))
            .thenReturn(Optional.empty());

        assertThrows(
            ResponseStatusException.class,
            () -> service.getById(999L)
        );
    }

    @Test
    void changeSupplierStatusToInactive() {
        Supplier supplier = new Supplier();
        supplier.setName("Test Supplier");
        supplier.setLocation("Colombo");
        supplier.setTelephone("0771234567");

        when(repository.findById(1L))
            .thenReturn(Optional.of(supplier));

        when(repository.save(any(Supplier.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        SupplierResponse response =
            service.changeStatus(1L, "Inactive");

        assertEquals("Inactive", response.getStatus());
    }

    @Test
    void invalidSupplierStatusShouldThrow() {
        assertThrows(
            ResponseStatusException.class,
            () -> service.changeStatus(1L, "Pending")
        );

        verify(repository, never()).save(any(Supplier.class));
    }

    @Test
    void deleteSupplierSuccessfully() {
        Supplier supplier = new Supplier();

        when(repository.findById(1L))
            .thenReturn(Optional.of(supplier));

        service.delete(1L);

        verify(repository).delete(supplier);
    }

    @Test
    void updateSupplierSuccessfully() {
        Supplier supplier = new Supplier();
        supplier.setName("Old Supplier");
        supplier.setLocation("Galle");
        supplier.setTelephone("0711111111");

        when(repository.findById(1L))
            .thenReturn(Optional.of(supplier));

        when(repository.save(any(Supplier.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));

        SupplierRequest updateRequest = request();
        updateRequest.setName("Updated Supplier");

        SupplierResponse response =
            service.update(1L, updateRequest);

        assertEquals("Updated Supplier", response.getName());
    }
}