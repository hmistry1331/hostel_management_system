package com.example.hostel_managment.demo.job.dto;

import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.domain.JobStatus;

public record SimilarJobResponse(Long id, String description, JobStatus status, int upvoteCount,
        String area) {

    public static SimilarJobResponse from(JobRequest job) {
        return new SimilarJobResponse(job.getId(), job.getProblemDescription(), job.getStatus(),
                job.getUpvoteCount(), job.getLocationPath());
    }
}
