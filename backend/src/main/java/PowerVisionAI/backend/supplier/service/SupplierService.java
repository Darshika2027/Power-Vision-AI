package PowerVisionAI.backend.supplier.service;

import PowerVisionAI.backend.supplier.dto.SupplierRequest;
import PowerVisionAI.backend.supplier.dto.SupplierResponse;
import PowerVisionAI.backend.supplier.entity.Supplier;
import PowerVisionAI.backend.supplier.repository.SupplierRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
@Transactional
public class SupplierService {

    private final SupplierRepository repository;

    public SupplierService(SupplierRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<SupplierResponse> getAll(
        String search,
        String status
    ) {
        return repository.findAll().stream()
            .filter(s -> search == null || search.isBlank()
                || s.getName().toLowerCase(Locale.ROOT)
                    .contains(search.trim().toLowerCase(Locale.ROOT))
                || s.getLocation().toLowerCase(Locale.ROOT)
                    .contains(search.trim().toLowerCase(Locale.ROOT)))
            .filter(s -> status == null || status.isBlank()
                || status.equalsIgnoreCase("All Status")
                || s.getStatus().equalsIgnoreCase(status))
            .map(SupplierResponse::new)
            .toList();
    }

    @Transactional(readOnly = true)
    public SupplierResponse getById(Long id) {
        return new SupplierResponse(findSupplier(id));
    }

    public SupplierResponse create(SupplierRequest request) {
        Supplier supplier = new Supplier();
        applyRequest(supplier, request);
        supplier.setStatus("Active");
        return new SupplierResponse(repository.save(supplier));
    }

    public SupplierResponse update(Long id, SupplierRequest request) {
        Supplier supplier = findSupplier(id);
        applyRequest(supplier, request);

        if (request.getStatus() != null) {
            supplier.setStatus(request.getStatus());
        }

        return new SupplierResponse(repository.save(supplier));
    }

    public SupplierResponse changeStatus(Long id, String status) {
        if (!"Active".equals(status) && !"Inactive".equals(status)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Status must be Active or Inactive"
            );
        }

        Supplier supplier = findSupplier(id);
        supplier.setStatus(status);
        return new SupplierResponse(repository.save(supplier));
    }

    public void delete(Long id) {
        Supplier supplier = findSupplier(id);
        repository.delete(supplier);
    }

    private Supplier findSupplier(Long id) {
        return repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Supplier not found: " + id
            ));
    }

    private void applyRequest(Supplier supplier, SupplierRequest request) {
        supplier.setName(request.getName().trim());
        supplier.setLocation(request.getLocation().trim());
        supplier.setTelephone(request.getTelephone().trim());
        supplier.setEmail(clean(request.getEmail()));
        supplier.setAddress(clean(request.getAddress()));
        supplier.setProducts(
            request.getProducts() == null ? 0 : request.getProducts()
        );
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
