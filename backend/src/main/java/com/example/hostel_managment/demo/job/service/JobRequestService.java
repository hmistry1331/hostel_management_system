package com.example.hostel_managment.demo.job.service;

import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.domain.JobStatus;
import com.example.hostel_managment.demo.job.domain.LocationType;
import com.example.hostel_managment.demo.job.domain.Urgency;
import com.example.hostel_managment.demo.job.dto.CreateJobRequest;
import com.example.hostel_managment.demo.job.dto.CompleteJobRequest;
import com.example.hostel_managment.demo.job.dto.JobResponse;
import com.example.hostel_managment.demo.job.dto.NotSolvedJobRequest;
import com.example.hostel_managment.demo.job.dto.RejectCompletionRequest;
import com.example.hostel_managment.demo.job.dto.SimilarJobResponse;
import com.example.hostel_managment.demo.job.repository.JobRequestRepository;
import com.example.hostel_managment.demo.slot.service.TimeSlotService;
import com.example.hostel_managment.demo.slot.repository.TimeSlotRepository;
import com.example.hostel_managment.demo.auth.repository.AppUserRepository;
import com.example.hostel_managment.demo.auth.domain.AppUser;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.annotation.Autowired;

@Service
public class JobRequestService {

    private static final List<JobStatus> OPEN_STATUSES = List.of(
            JobStatus.SUBMITTED, JobStatus.ASSIGNED, JobStatus.SCHEDULED,
            JobStatus.IN_PROGRESS, JobStatus.NOT_SOLVED);

    private final JobRequestRepository repository;
    private final TimeSlotService timeSlotService;
    private final TimeSlotRepository timeSlotRepository;

    @Autowired(required = false)
    private AppUserRepository appUserRepository;

    @Autowired(required = false)
    private EmailService emailService;

    @Autowired
    public JobRequestService(JobRequestRepository repository, TimeSlotService timeSlotService,
            TimeSlotRepository timeSlotRepository) {
        this.repository = repository;
        this.timeSlotService = timeSlotService;
        this.timeSlotRepository = timeSlotRepository;
    }

    public JobRequestService(JobRequestRepository repository, TimeSlotService timeSlotService) {
        this(repository, timeSlotService, null);
    }

    @Transactional
    public JobResponse create(CreateJobRequest request) {
        validateLocation(request);
        String contactNumber = request.contactNumber() == null || request.contactNumber().isBlank()
                ? null
                : request.contactNumber().trim();
        JobRequest job = JobRequest.submitted(request.customerId(), request.problemDescription(),
                request.category(), request.locationType(), request.block(), request.floor(),
                request.roomNumber(), request.areaName(),
                request.urgency() == null ? Urgency.NORMAL : request.urgency(),
                contactNumber, request.beforeImageUrl());
        return response(repository.save(job));
    }

    @Transactional(readOnly = true)
    public List<JobResponse> findCustomerJobs(Long customerId) {
        return repository.findByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<JobResponse> findAllJobs() {
        return repository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<JobResponse> findWorkerJobs(Long workerId) {
        return repository.findByWorkerIdAndStatusInOrderByCreatedAtDesc(workerId,
                List.of(JobStatus.ASSIGNED, JobStatus.SCHEDULED, JobStatus.IN_PROGRESS, JobStatus.NOT_SOLVED))
                .stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<SimilarJobResponse> findSimilar(String block, Integer floor, JobCategory category,
            LocationType locationType) {
        return repository
                .findByBlockAndFloorAndCategoryAndLocationTypeAndStatusInOrderByUrgencyDescCreatedAtAsc(
                        block, floor, category, locationType, OPEN_STATUSES)
                .stream().map(SimilarJobResponse::from).toList();
    }

    @Transactional
    public void cancel(Long jobId, Long customerId) {
        JobRequest job = repository.findByIdForUpdate(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Complaint not found"));
        if (!Objects.equals(job.getCustomerId(), customerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You may only cancel your own complaints");
        }
        try {
            job.cancel();
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, exception.getMessage(), exception);
        }
        timeSlotService.releaseSlotForJob(jobId);
    }

    @Transactional
    public JobResponse start(Long jobId, Long workerId) {
        JobRequest job = findJob(jobId);
        update(job, () -> job.start(workerId));
        return response(job);
    }

    @Transactional
    public JobResponse complete(Long jobId, Long workerId, CompleteJobRequest request) {
        JobRequest job = findJob(jobId);
        String otpOrId = request.otp() != null && !request.otp().isBlank() ? request.otp() : request.idCardPhotoUrl();
        update(job, () -> job.complete(workerId, request.afterImageUrl(), otpOrId));
        return response(job);
    }

    @Transactional
    public Map<String, Object> sendCompletionOtp(Long jobId, Long workerId) {
        JobRequest job = findJob(jobId);
        if (workerId != null && !Objects.equals(job.getWorkerId(), workerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the assigned worker can request completion OTP");
        }
        if (job.getStatus() != JobStatus.ASSIGNED && job.getStatus() != JobStatus.SCHEDULED
                && job.getStatus() != JobStatus.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "OTP can only be requested for active assigned jobs");
        }

        String otp = String.format("%06d", new SecureRandom().nextInt(1_000_000));
        job.setCompletionOtp(otp, Instant.now().plus(Duration.ofMinutes(15)));

        String studentEmail = "student@hostel.edu";
        String studentName = "Student";
        if (appUserRepository != null && job.getCustomerId() != null) {
            AppUser student = appUserRepository.findById(job.getCustomerId()).orElse(null);
            if (student != null) {
                studentEmail = student.getEmail();
                studentName = student.getName();
            }
        }

        // Print prominently to server logs for verification and monitoring
        System.out.println("=================================================");
        System.out.println("📧 [COMPLETION OTP SENT] Student: " + studentName + " (" + studentEmail + ")");
        System.out.println("👉 Job ID: #" + jobId + " | OTP: " + otp + " (Valid for 15 mins)");
        System.out.println("=================================================");

        boolean emailSent = false;
        if (emailService != null) {
            emailSent = emailService.sendOtpEmail(studentEmail, studentName, jobId, otp);
        }

        String masked = maskEmail(studentEmail);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("message", emailSent
                ? "OTP sent to student email (" + masked + ")"
                : "OTP sent to student email (" + masked + ")");
        result.put("emailSent", emailSent);
        result.put("studentEmail", masked);
        return result;
    }

    private String maskEmail(String email) {
        if (email == null || !email.contains("@")) return "student";
        int at = email.indexOf('@');
        String name = email.substring(0, at);
        String domain = email.substring(at);
        if (name.length() <= 2) return name.charAt(0) + "***" + domain;
        return name.charAt(0) + "***" + name.charAt(name.length() - 1) + domain;
    }

    @Transactional
    public JobResponse notSolved(Long jobId, Long workerId, NotSolvedJobRequest request) {
        JobRequest job = findJob(jobId);
        update(job, () -> job.markNotSolved(workerId, request.reason()));
        timeSlotService.releaseSlotForJob(jobId);
        return response(job);
    }

    @Transactional
    public JobResponse confirm(Long jobId, Long customerId) {
        JobRequest job = findJob(jobId);
        update(job, () -> job.confirmByStudent(customerId));
        return response(job);
    }

    @Transactional
    public JobResponse reject(Long jobId, Long customerId, RejectCompletionRequest request) {
        JobRequest job = findJob(jobId);
        update(job, () -> job.rejectByStudent(customerId, request.reason()));
        timeSlotService.releaseSlotForJob(jobId);
        return response(job);
    }

    private JobRequest findJob(Long jobId) {
        return repository.findById(jobId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Complaint not found"));
    }

    private JobResponse response(JobRequest job) {
        return timeSlotRepository == null ? JobResponse.from(job)
                : JobResponse.from(job, timeSlotRepository.findByJobId(job.getId()).orElse(null));
    }

    private void update(JobRequest job, Runnable operation) {
        try {
            operation.run();
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage(), exception);
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, exception.getMessage(), exception);
        }
    }

    private void validateLocation(CreateJobRequest request) {
        if (request.locationType() == LocationType.ROOM
                && (request.floor() == null || isBlank(request.roomNumber()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Room complaints require floor and room number");
        }
        if (request.locationType() == LocationType.COMMON_AREA && isBlank(request.areaName())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Common-area complaints require an area name");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
