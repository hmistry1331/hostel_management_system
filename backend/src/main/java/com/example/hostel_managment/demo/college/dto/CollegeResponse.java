package com.example.hostel_managment.demo.college.dto;

import com.example.hostel_managment.demo.college.domain.College;

public record CollegeResponse(Long id, String name) {
    public static CollegeResponse from(College college) {
        return new CollegeResponse(college.getId(), college.getName());
    }
}
