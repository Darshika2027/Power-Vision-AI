package PowerVisionAI.backend.supplier.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class SupplierRequest {

    @NotBlank(message = "Supplier name is required")
    @Size(max = 150)
    private String name;

    @NotBlank(message = "Location is required")
    @Size(max = 100)
    private String location;

    @NotBlank(message = "Telephone is required")
    @Size(max = 30)
    private String telephone;

    @Email(message = "Invalid email address")
    @Size(max = 150)
    private String email;

    @Size(max = 500)
    private String address;

    @Min(value = 0, message = "Products cannot be negative")
    private Integer products = 0;

    @Pattern(regexp = "Active|Inactive",
        message = "Status must be Active or Inactive")
    private String status = "Active";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public String getTelephone() { return telephone; }
    public void setTelephone(String telephone) { this.telephone = telephone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public Integer getProducts() { return products; }
    public void setProducts(Integer products) { this.products = products; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
