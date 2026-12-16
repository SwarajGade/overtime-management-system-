package com.otms.user.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.common.enums.RoleType;

import jakarta.persistence.*;
import java.util.UUID;
import java.util.Set;
import java.util.HashSet;
import com.otms.employee.entity.Employee;
import com.otms.security.PermissionCode;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "users")
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "username",
            nullable = false,
            unique = true,
            length = 50
    )
    private String username;

    @Column(
            name = "password_hash",
            nullable = false,
            length = 255
    )
    private String passwordHash;

    @Column(name = "password_change_required", nullable = false)
    private boolean passwordChangeRequired;

    @Column(name = "credential_version", nullable = false)
    private UUID credentialVersion = UUID.randomUUID();

    @Column(
            name = "full_name",
            nullable = false,
            length = 150
    )
    private String fullName;

    @Column(name = "email", length = 150)
    private String email;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false, length = 30)
    private RoleType role;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_id", unique = true)
    private Employee employee;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_permissions", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "permission_code", nullable = false, length = 80)
    @Enumerated(EnumType.STRING)
    private Set<PermissionCode> permissions = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_access_departments", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "department_id", nullable = false)
    private Set<Long> accessDepartmentIds = new HashSet<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "user_access_employees", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "employee_id", nullable = false)
    private Set<Long> accessEmployeeIds = new HashSet<>();

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;
}
