package PowerVisionAI.backend.supplier.repository;

import PowerVisionAI.backend.supplier.entity.Supplier;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {

    @Query("""
        SELECT s FROM Supplier s
        WHERE
        (
            :search = '' OR
            LOWER(s.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(s.location) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(COALESCE(s.telephone, '')) LIKE LOWER(CONCAT('%', :search, '%')) OR
            LOWER(COALESCE(s.email, '')) LIKE LOWER(CONCAT('%', :search, '%'))
        )
        AND (:status IS NULL OR LOWER(s.status) = LOWER(:status))
        ORDER BY s.id DESC
    """)
    List<Supplier> searchSuppliers(
        @Param("search") String search,
        @Param("status") String status
    );
}
