package com.otms.dailyproductivity.worktype.entity;

import com.otms.common.entity.BaseEntity;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "productivity_work_types")
public class ProductivityWorkType extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(
            name = "name",
            nullable = false,
            length = 100
    )
    private String name;

    @Column(
            name = "target",
            nullable = false,
            precision = 12,
            scale = 3
    )
    private BigDecimal target;

    @Column(
            name = "active",
            nullable = false
    )
    private boolean active = true;

    @Version
    @Column(
            name = "version",
            nullable = false
    )
    private Long version;
}