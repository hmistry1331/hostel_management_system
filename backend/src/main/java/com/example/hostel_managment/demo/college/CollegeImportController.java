package com.example.hostel_managment.demo.college;

import com.example.hostel_managment.demo.college.service.CollegeImportService;
import com.example.hostel_managment.demo.location.dto.CollegeImportResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/system-head/colleges/import")
@PreAuthorize("hasRole('SYSTEM_HEAD')")
public class CollegeImportController {
    private final CollegeImportService service;

    public CollegeImportController(CollegeImportService service) {
        this.service = service;
    }

    @PostMapping("/preview")
    public CollegeImportResponse preview(@RequestParam("file") MultipartFile file) {
        return service.preview(file);
    }

    @PostMapping
    public ResponseEntity<CollegeImportResponse> importColleges(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.importCsv(file));
    }
}
