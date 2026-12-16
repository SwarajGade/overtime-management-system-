package com.otms.sanghi.role.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.otms.sanghi.role.entity.Role;

import java.util.List;
import java.util.Optional;

public interface RoleRepository
        extends JpaRepository<Role, Long> {

    boolean existsByCode(String code);

    Optional<Role> findByCode(String code);

    List<Role> findAllByActiveTrueOrderByNameAsc();

    @Query("""
            SELECT r FROM Role r
            WHERE (
                :search = ''
                OR LOWER(r.name) LIKE
                    LOWER(CONCAT('%', :search, '%'))
                OR LOWER(r.code) LIKE
                    LOWER(CONCAT('%', :search, '%'))
            )
            AND (
                :active IS NULL
                OR r.active = :active
            )
            ORDER BY r.name
            """)
    List<Role> searchRoles(@Param("search") String search, @Param("active") Boolean active);
}