package com.example.hostel_managment.demo.auth.dto;

public record SignupResponse(AuthResponse auth, boolean verificationRequired, String message) {
}
