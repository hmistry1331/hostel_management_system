package com.example.hostel_managment.demo.job.controller;

import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.dto.CreateJobRequest;
import com.example.hostel_managment.demo.job.dto.CompleteJobRequest;
import com.example.hostel_managment.demo.job.dto.JobResponse;
import com.example.hostel_managment.demo.job.dto.NotSolvedJobRequest;
import com.example.hostel_managment.demo.job.dto.RejectCompletionRequest;
import com.example.hostel_managment.demo.job.dto.SimilarJobResponse;
import com.example.hostel_managment.demo.job.service.JobRequestService;
import com.example.hostel_managment.demo.auth.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/jobs")
public class JobRequestController {

    private final JobRequestService service;

    public JobRequestController(JobRequestService service) {
        this.service = service;
    }

    @PostMapping("/create")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<JobResponse> create(@Valid @RequestBody CreateJobRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        CreateJobRequest authenticatedRequest = new CreateJobRequest(user.userId(),
                request.locationId(), request.problemDescription(), request.category(),
                request.urgency(), request.contactNumber(), request.beforeImageUrl());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(authenticatedRequest, user.collegeId()));
    }

    @GetMapping("/customer/{customerId}")
    @PreAuthorize("hasRole('STUDENT')")
    public List<JobResponse> customerJobs(@PathVariable Long customerId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.findCustomerJobs(user.userId(), user.collegeId());
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public List<JobResponse> adminJobs(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.findAllJobs(user.collegeId());
    }

    @GetMapping("/worker")
    @PreAuthorize("hasRole('WORKER')")
    public List<JobResponse> workerJobs(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.findWorkerJobs(requireWorkerId(user), user.collegeId());
    }

    @GetMapping("/similar")
    @PreAuthorize("hasRole('STUDENT')")
    public List<SimilarJobResponse> similar(@RequestParam Long locationId,
            @RequestParam JobCategory category, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.findSimilar(locationId, user.collegeId(), category);
    }

    @PutMapping("/{jobId}/cancel")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<Void> cancel(@PathVariable Long jobId, @RequestParam(required = false) Long customerId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        service.cancel(jobId, user.userId(), user.collegeId());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{jobId}/start")
    @PreAuthorize("hasRole('WORKER')")
    public JobResponse start(@PathVariable Long jobId, @RequestParam(required = false) Long workerId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.start(jobId, requireWorkerId(user), user.collegeId());
    }

    @PostMapping("/{jobId}/complete")
    @PreAuthorize("hasRole('WORKER')")
    public JobResponse complete(@PathVariable Long jobId, @RequestParam(required = false) Long workerId,
            @Valid @RequestBody CompleteJobRequest request, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.complete(jobId, requireWorkerId(user), request, user.collegeId());
    }

    @PutMapping("/{jobId}/not-solved")
    @PreAuthorize("hasRole('WORKER')")
    public JobResponse notSolved(@PathVariable Long jobId, @RequestParam(required = false) Long workerId,
            @Valid @RequestBody NotSolvedJobRequest request, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.notSolved(jobId, requireWorkerId(user), request, user.collegeId());
    }

    @PutMapping("/admin/{jobId}/start")
    @PreAuthorize("hasRole('ADMIN')")
    public JobResponse adminStart(@PathVariable Long jobId, @RequestParam Long workerId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.start(jobId, workerId, user.collegeId());
    }

    @PostMapping("/admin/{jobId}/complete")
    @PreAuthorize("hasRole('ADMIN')")
    public JobResponse adminComplete(@PathVariable Long jobId, @RequestParam Long workerId,
            @Valid @RequestBody CompleteJobRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.complete(jobId, workerId, request, user.collegeId());
    }

    @PutMapping("/admin/{jobId}/not-solved")
    @PreAuthorize("hasRole('ADMIN')")
    public JobResponse adminNotSolved(@PathVariable Long jobId, @RequestParam Long workerId,
            @Valid @RequestBody NotSolvedJobRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.notSolved(jobId, workerId, request, user.collegeId());
    }

    @PutMapping("/{jobId}/confirm")
    @PreAuthorize("hasRole('STUDENT')")
    public JobResponse confirm(@PathVariable Long jobId, @RequestParam(required = false) Long customerId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.confirm(jobId, user.userId(), user.collegeId());
    }

    @PutMapping("/{jobId}/reject")
    @PreAuthorize("hasRole('STUDENT')")
    public JobResponse reject(@PathVariable Long jobId, @RequestParam(required = false) Long customerId,
            @Valid @RequestBody RejectCompletionRequest request, @AuthenticationPrincipal AuthenticatedUser user) {
        return service.reject(jobId, user.userId(), request, user.collegeId());
    }

    private Long requireWorkerId(AuthenticatedUser user) {
        if (user.workerId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Worker profile is required");
        }
        return user.workerId();
    }
}
