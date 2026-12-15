package com.otms.user.repository;

import com.otms.user.entity.User;
import com.otms.common.enums.RoleType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository
        extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    long countByRoleAndActiveTrue(RoleType role);

    Optional<User> findByEmployee_Id(Long employeeId);

    boolean existsByEmployee_Id(Long employeeId);
}
