package com.otms.sanghi.permission.entity;

import com.otms.common.entity.BaseEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "permissions")
@Getter
@Setter
public class Permission extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 100, updatable = false)
    private String code;
    @Column(nullable = false, length = 150)
    private String name;
    @Column(length = 500)
    private String description;
    @Column(name = "module_code", nullable = false, length = 60, updatable = false)
    private String moduleCode;
    @Column(name = "system_permission", nullable = false, updatable = false)
    private boolean systemPermission = true;
    @Column(nullable = false)
    private boolean active = true;
    @Version
    private Long version;
}
