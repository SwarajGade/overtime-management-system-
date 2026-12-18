package com.otms.sanghi.user.entity;

import com.otms.common.entity.BaseEntity;
import com.otms.common.enums.RoleType;
import com.otms.sanghi.role.entity.Role;
import com.otms.employee.entity.Employee;

import jakarta.persistence.*;

import java.util.Set;
import java.util.HashSet;
import java.util.UUID;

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

        @Column(name = "username", nullable = false, unique = true, length = 50)
        private String username;

        @Column(name = "password_hash", nullable = false, length = 255)
        private String passwordHash;

        @Column(name = "password_change_required", nullable = false)
        private boolean passwordChangeRequired;

        @Column(name = "credential_version", nullable = false)
        private UUID credentialVersion = UUID.randomUUID();

        @Column(name = "full_name", nullable = false, length = 150)
        private String fullName;

        @Column(name = "email", length = 150)
        private String email;

        @Enumerated(EnumType.STRING)
        @Column(name = "role", nullable = false, length = 30)
        private RoleType role;

        @Column(name = "active", nullable = false)
        private boolean active = true;

        @Version
        @Column(name = "version", nullable = false)
        private Long version;

        @ManyToMany(fetch = FetchType.LAZY)
        @JoinTable(
                name = "user_roles",
                joinColumns = @JoinColumn(name = "user_id"), 
                inverseJoinColumns = @JoinColumn(name = "role_id")
        )
        private Set<Role> roles = new HashSet<>();

        @OneToOne(fetch = FetchType.LAZY)
        @JoinColumn(name = "employee_id", unique = true)
        private Employee employee;
}
