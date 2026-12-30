package PowerVisionAI.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String sku;

    @Column(length = 100)
    private String barcode;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal cost;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal selling;

    @Column(nullable = false)
    private Integer stock;

    @Column(nullable = false)
    private boolean active = true;

    private String icon;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    protected Product() {}

    @PrePersist
    void createDates() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void updateDate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String v) { name = v; }
    public String getSku() { return sku; }
    public void setSku(String v) { sku = v; }
    public String getBarcode() { return barcode; }
    public void setBarcode(String v) { barcode = v; }
    public String getCategory() { return category; }
    public void setCategory(String v) { category = v; }
    public BigDecimal getCost() { return cost; }
    public void setCost(BigDecimal v) { cost = v; }
    public BigDecimal getSelling() { return selling; }
    public void setSelling(BigDecimal v) { selling = v; }
    public Integer getStock() { return stock; }
    public void setStock(Integer v) { stock = v; }
    public boolean isActive() { return active; }
    public void setActive(boolean v) { active = v; }
    public String getIcon() { return icon; }
    public void setIcon(String v) { icon = v; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
