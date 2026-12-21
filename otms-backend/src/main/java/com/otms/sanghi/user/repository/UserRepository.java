package com.otms.sanghi.user.repository;

import com.otms.sanghi.user.entity.User;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByUsername(String username);

    @EntityGraph(attributePaths = { "roles", "roles.permissions" })
    @Query("select u from User u where u.username = :username")
    Optional<User> findWithRolesByUsername(@Param("username") String username);

    boolean existsByUsername(String username);

    boolean existsByEmployee_Id(Long employeeId);

    @Query("select count(distinct u.id) from User u join u.roles r where u.active = true and r.active = true and r.code = :code")
    long countActiveUsersWithRoleCode(@Param("code") String code);

    @Query("select count(distinct u.id) from User u join u.roles r where r.code = :code")
    long countUsersWithRoleCode(@Param("code") String code);

    @Query("""
            SELECT u.username
            FROM User u
            WHERE u.active = true
            ORDER BY u.username ASC
            """)
    List<String> findActiveUsernames();

    Optional<User> findByEmailIgnoreCase(String email);

    List<User> findAllByEmailIgnoreCaseAndActiveTrue(String email);
}
