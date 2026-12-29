package com.otms.dailyproductivity.worktype.repository;

import com.otms.dailyproductivity.worktype.entity.ProductivityWorkType;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductivityWorkTypeRepository
        extends JpaRepository<ProductivityWorkType, Long> {

    List<ProductivityWorkType> findAllByOrderByNameAsc();

    List<ProductivityWorkType>
            findAllByActiveOrderByNameAsc(boolean active);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(
            String name,
            Long id
    );
}