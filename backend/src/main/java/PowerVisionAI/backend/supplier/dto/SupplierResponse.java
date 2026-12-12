package PowerVisionAI.backend.supplier.dto;

import PowerVisionAI.backend.supplier.entity.Supplier;
import java.time.LocalDateTime;

public class SupplierResponse {

    private Long id;
    private String name;
    private String location;
    private String telephone;
    private String email;
    private String address;
    private Integer products;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public SupplierResponse(Supplier supplier) {
        this.id = supplier.getId();
        this.name = supplier.getName();
        this.location = supplier.getLocation();
        this.telephone = supplier.getTelephone();
        this.email = supplier.getEmail();
        this.address = supplier.getAddress();
        this.products = supplier.getProducts();
        this.status = supplier.getStatus();
        this.createdAt = supplier.getCreatedAt();
        this.updatedAt = supplier.getUpdatedAt();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public String getLocation() { return location; }
    public String getTelephone() { return telephone; }
    public String getEmail() { return email; }
    public String getAddress() { return address; }
    public Integer getProducts() { return products; }
    public String getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
