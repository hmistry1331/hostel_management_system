package com.example.hostel_managment.demo.location.domain;

import com.example.hostel_managment.demo.college.domain.College;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "hostel_locations", uniqueConstraints = {
        @UniqueConstraint(name = "uk_location_college_code", columnNames = { "college_id", "code" })
})
@Getter
@NoArgsConstructor
public class HostelLocation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "college_id", nullable = false)
    private College college;

    @Column(nullable = false, length = 100)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "level_name", nullable = false, length = 30)
    private String levelName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private HostelLocation parent;

    public HostelLocation(College college, String code, String name, String levelName, HostelLocation parent) {
        this.college = college;
        this.code = code;
        update(name, levelName, parent);
    }

    public void update(String name, String levelName, HostelLocation parent) {
        this.name = name;
        this.levelName = levelName;
        this.parent = parent;
    }

    public String getFullPath() {
        return parent == null ? name : parent.getFullPath() + " / " + name;
    }
}
