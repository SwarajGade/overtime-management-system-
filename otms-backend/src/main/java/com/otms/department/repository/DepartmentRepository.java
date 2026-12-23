package com.otms.department.repository;

import com.otms.department.entity.Department;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DepartmentRepository
        extends JpaRepository<Department, Long> {
    @Query("select d.id from Department d")
    List<Long> findAllIds();


    Optional<Department> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(
            String name,
            Long id
    );

    Page<Department> findByActive(
            boolean active,
            Pageable pageable
    );

    Optional<Department> findByIdAndActiveTrue(
            Long id
    );
    
    Optional<Department> findByCodeIgnoreCase(String code);
}
