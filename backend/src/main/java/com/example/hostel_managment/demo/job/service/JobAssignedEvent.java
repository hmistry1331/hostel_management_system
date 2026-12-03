package com.example.hostel_managment.demo.job.service;

public record JobAssignedEvent(
        String event,
        Long jobId,
        String workerName,
        String workerEmail,
        String studentName,
        String problemDescription,
        String category,
        String urgency,
        String locationPath,
        String wing,
        String subwing,
        String block,
        String floor,
        String room,
        String contactNumber) {
}
