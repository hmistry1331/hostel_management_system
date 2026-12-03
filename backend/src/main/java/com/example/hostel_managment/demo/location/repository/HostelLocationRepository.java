package com.example.hostel_managment.demo.location.repository;

import com.example.hostel_managment.demo.location.domain.HostelLocation;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HostelLocationRepository extends JpaRepository<HostelLocation, Long> {
    List<HostelLocation> findByCollegeIdAndParentIsNullOrderByNameAsc(Long collegeId);

    List<HostelLocation> findByCollegeIdAndParentIdOrderByNameAsc(Long collegeId, Long parentId);

    Optional<HostelLocation> findByCollegeIdAndCode(Long collegeId, String code);

    Optional<HostelLocation> findByIdAndCollegeId(Long id, Long collegeId);

    List<HostelLocation> findByCollegeId(Long collegeId);

    boolean existsByCollegeIdAndParentId(Long collegeId, Long parentId);
}
