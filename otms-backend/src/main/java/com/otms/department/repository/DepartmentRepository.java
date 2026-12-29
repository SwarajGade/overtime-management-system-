package com.otms.department.repository;

import com.otms.department.entity.Department;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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
                        Long id);

        Page<Department> findByActive(
                        boolean active,
                        Pageable pageable);

        Optional<Department> findByIdAndActiveTrue(
                        Long id);

        Optional<Department> findByCodeIgnoreCase(String code);

        @Query("""
                        SELECT d
                        FROM Department d
                        WHERE (
                            :search = ''
                            OR LOCATE(LOWER(:search), LOWER(d.name)) > 0
                            OR LOCATE(LOWER(:search), LOWER(d.code)) > 0
                        )
                        AND (
                            :cell IS NULL
                            OR d.cell = :cell
                        )
                        AND (
                            :active IS NULL
                            OR d.active = :active
                        )
                        """)
        Page<Department> findFilteredDepartments(

                        @Param("search") String search,

                        @Param("cell") Boolean cell,

                        @Param("active") Boolean active,

                        Pageable pageable);
}
