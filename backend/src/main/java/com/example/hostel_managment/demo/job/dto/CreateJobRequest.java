package com.example.hostel_managment.demo.job.dto;

import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.domain.Urgency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateJobRequest(
        @NotNull Long customerId,
        @NotNull Long locationId,
        @NotBlank @Size(max = 2000) String problemDescription,
        @NotNull JobCategory category,
        Urgency urgency,
        @Size(max = 30) String contactNumber,
        @Size(max = 500) String beforeImageUrl) {
}
