package com.example.hostel_managment.demo.college;

import com.example.hostel_managment.demo.college.dto.CollegeResponse;
import com.example.hostel_managment.demo.college.service.CollegeDirectoryService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/colleges")
public class CollegeController {
    private final CollegeDirectoryService service;

    public CollegeController(CollegeDirectoryService service) {
        this.service = service;
    }

    @GetMapping
    public List<CollegeResponse> list() {
        return service.list();
    }
}
