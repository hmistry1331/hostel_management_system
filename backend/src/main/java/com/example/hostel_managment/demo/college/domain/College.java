package com.example.hostel_managment.demo.college.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "colleges")
@Getter
@NoArgsConstructor
public class College {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 160)
    private String name;

    @Column(name = "wing_count", nullable = false)
    private int wingCount;

    @Column(name = "subwing_count", nullable = false)
    private int subwingCount;

    @Column(name = "floor_count", nullable = false)
    private int floorCount;

    @Column(name = "room_count", nullable = false)
    private int roomCount;

    @Column(nullable = false)
    private boolean registered;

    @Column(name = "supervisor_email", length = 254)
    private String supervisorEmail;

    public College(String name, int wingCount, int subwingCount, int floorCount, int roomCount) {
        update(name, wingCount, subwingCount, floorCount, roomCount);
    }

    public void update(String name, int wingCount, int subwingCount, int floorCount, int roomCount) {
        this.name = name;
        this.wingCount = wingCount;
        this.subwingCount = subwingCount;
        this.floorCount = floorCount;
        this.roomCount = roomCount;
    }

    public void markRegistered() {
        this.registered = true;
    }

    public void setSupervisorEmail(String supervisorEmail) {
        this.supervisorEmail = supervisorEmail;
    }
}
