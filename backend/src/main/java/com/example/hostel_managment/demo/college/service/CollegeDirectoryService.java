package com.example.hostel_managment.demo.college.service;

import com.example.hostel_managment.demo.college.dto.CollegeResponse;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CollegeDirectoryService {
    private final CollegeRepository repository;

    public CollegeDirectoryService(CollegeRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<CollegeResponse> list() {
        return repository.findByRegisteredTrueOrderByNameAsc().stream().map(CollegeResponse::from).toList();
    }
}
