package com.example.hostel_managment.demo.location.service;

import com.example.hostel_managment.demo.location.domain.HostelLocation;
import com.example.hostel_managment.demo.location.dto.HostelLocationResponse;
import com.example.hostel_managment.demo.location.repository.HostelLocationRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class HostelLocationService {
    private final HostelLocationRepository repository;

    public HostelLocationService(HostelLocationRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<HostelLocationResponse> children(Long collegeId, Long parentId) {
        if (collegeId == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This account is not associated with a college");
        }
        List<HostelLocation> children;
        if (parentId == null) {
            children = repository.findByCollegeIdAndParentIsNullOrderByNameAsc(collegeId);
        } else {
            if (!repository.findByIdAndCollegeId(parentId, collegeId).isPresent()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent location not found");
            }
            children = repository.findByCollegeIdAndParentIdOrderByNameAsc(collegeId, parentId);
        }
        return children.stream()
                .map(location -> HostelLocationResponse.from(location,
                        repository.existsByCollegeIdAndParentId(collegeId, location.getId())))
                .toList();
    }
}
