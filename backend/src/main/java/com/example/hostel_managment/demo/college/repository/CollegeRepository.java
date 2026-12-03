package com.example.hostel_managment.demo.college.repository;

import com.example.hostel_managment.demo.college.domain.College;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CollegeRepository extends JpaRepository<College, Long> {
    List<College> findAllByOrderByNameAsc();

    List<College> findByRegisteredTrueOrderByNameAsc();

    Optional<College> findByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCase(String name);
}
