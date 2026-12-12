package PowerVisionAI.backend.supplier.controller;

import PowerVisionAI.backend.supplier.dto.SupplierRequest;
import PowerVisionAI.backend.supplier.dto.SupplierResponse;
import PowerVisionAI.backend.supplier.service.SupplierService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/suppliers")
public class SupplierController {

    private final SupplierService service;

    public SupplierController(SupplierService service) {
        this.service = service;
    }

    @GetMapping
    public List<SupplierResponse> getAll(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) String status
    ) {
        return service.getAll(search, status);
    }

    @GetMapping("/{id}")
    public SupplierResponse getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SupplierResponse create(
        @Valid @RequestBody SupplierRequest request
    ) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public SupplierResponse update(
        @PathVariable Long id,
        @Valid @RequestBody SupplierRequest request
    ) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public SupplierResponse changeStatus(
        @PathVariable Long id,
        @RequestBody Map<String, String> body
    ) {
        return service.changeStatus(id, body.get("status"));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
