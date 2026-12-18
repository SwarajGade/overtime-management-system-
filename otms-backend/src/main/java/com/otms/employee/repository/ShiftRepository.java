package com.otms.employee.repository;

import com.otms.employee.entity.Shift;
import java.util.Optional;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShiftRepository extends JpaRepository<Shift, Long> {
    Optional<Shift> findByCode(String code);
    boolean existsByCodeIgnoreCase(String code);
    List<Shift> findAllByOrderByNameAsc();
}
