package com.example.hostel_managment.demo.job.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompleteJobRequest(
        @NotBlank @Size(max = 500) String afterImageUrl,
        @Size(max = 500) String idCardPhotoUrl,
        @Size(max = 10) String otp) {
    public CompleteJobRequest(String afterImageUrl, String idCardPhotoUrl) {
        this(afterImageUrl, idCardPhotoUrl, null);
    }
}
