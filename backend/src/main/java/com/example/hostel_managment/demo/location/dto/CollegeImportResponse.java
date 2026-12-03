package com.example.hostel_managment.demo.location.dto;

import java.util.List;

public record CollegeImportResponse(boolean valid, int rowCount, int importedCount, List<String> errors) {
}
