package com.example.hostel_managment.demo.job.service;

import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.domain.JobStatus;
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
import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.location.repository.HostelLocationRepository;
import java.util.List;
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
    private final CollegeRepository collegeRepository;
    private final HostelLocationRepository locationRepository;

    @Autowired
    public JobRequestService(JobRequestRepository repository, TimeSlotService timeSlotService,
            TimeSlotRepository timeSlotRepository, CollegeRepository collegeRepository,
            HostelLocationRepository locationRepository) {
        this.repository = repository;
        this.timeSlotService = timeSlotService;
        this.timeSlotRepository = timeSlotRepository;
        this.collegeRepository = collegeRepository;
        this.locationRepository = locationRepository;
    }

    public JobRequestService(JobRequestRepository repository, TimeSlotService timeSlotService) {
        this(repository, timeSlotService, null, null, null);
    }

    public JobRequestService(JobRequestRepository repository, TimeSlotService timeSlotService,
            TimeSlotRepository timeSlotRepository) {
        this(repository, timeSlotService, timeSlotRepository, null, null);
    }

    @Transactional
    public JobResponse create(CreateJobRequest request, Long collegeId) {
        if (collegeId == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This account is not associated with a college");
        }
        College college = collegeRepository.findById(collegeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Supervisor college is not configured"));
        var location = locationRepository.findByIdAndCollegeId(request.locationId(), collegeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Selected location does not belong to your college"));
        if (locationRepository.existsByCollegeIdAndParentId(collegeId, location.getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Select a specific location with no child locations");
        }
        String contactNumber = request.contactNumber() == null || request.contactNumber().isBlank()
                ? null
                : request.contactNumber().trim();
        JobRequest job = JobRequest.submittedAt(request.customerId(), request.problemDescription(),
                request.category(), college, location,
                request.urgency() == null ? Urgency.NORMAL : request.urgency(),
                contactNumber, request.beforeImageUrl());
        return response(repository.save(job));
    }

    @Transactional(readOnly = true)
    public List<JobResponse> findCustomerJobs(Long customerId, Long collegeId) {
        return repository.findByCustomerIdAndCollegeIdOrderByCreatedAtDesc(customerId, collegeId)
                .stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<JobResponse> findAllJobs(Long collegeId) {
        return repository.findByCollegeIdOrderByCreatedAtDesc(collegeId)
                .stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<JobResponse> findWorkerJobs(Long workerId, Long collegeId) {
        return repository.findByWorkerIdAndCollegeIdAndStatusInOrderByCreatedAtDesc(workerId, collegeId,
                List.of(JobStatus.ASSIGNED, JobStatus.SCHEDULED, JobStatus.IN_PROGRESS, JobStatus.NOT_SOLVED))
                .stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<SimilarJobResponse> findSimilar(Long locationId, Long collegeId, JobCategory category) {
        if (locationRepository.findByIdAndCollegeId(locationId, collegeId).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Location not found in your college");
        }
        return repository
                .findByLocation_IdAndCollegeIdAndCategoryAndStatusInOrderByUrgencyDescCreatedAtAsc(
                        locationId, collegeId, category, OPEN_STATUSES)
                .stream().map(SimilarJobResponse::from).toList();
    }

    @Transactional
    public void cancel(Long jobId, Long customerId, Long collegeId) {
        JobRequest job = repository.findByIdAndCollegeIdForUpdate(jobId, collegeId)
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
    public JobResponse start(Long jobId, Long workerId, Long collegeId) {
        JobRequest job = findJob(jobId, collegeId);
        update(job, () -> job.start(workerId));
        return response(job);
    }

    @Transactional
    public JobResponse complete(Long jobId, Long workerId, CompleteJobRequest request, Long collegeId) {
        JobRequest job = findJob(jobId, collegeId);
        update(job, () -> job.complete(workerId, request.afterImageUrl(),
                request.idCardPhotoUrl()));
        return response(job);
    }

    @Transactional
    public JobResponse notSolved(Long jobId, Long workerId, NotSolvedJobRequest request, Long collegeId) {
        JobRequest job = findJob(jobId, collegeId);
        update(job, () -> job.markNotSolved(workerId, request.reason()));
        timeSlotService.releaseSlotForJob(jobId);
        return response(job);
    }

    @Transactional
    public JobResponse confirm(Long jobId, Long customerId, Long collegeId) {
        JobRequest job = findJob(jobId, collegeId);
        update(job, () -> job.confirmByStudent(customerId));
        return response(job);
    }

    @Transactional
    public JobResponse reject(Long jobId, Long customerId, RejectCompletionRequest request, Long collegeId) {
        JobRequest job = findJob(jobId, collegeId);
        update(job, () -> job.rejectByStudent(customerId, request.reason()));
        timeSlotService.releaseSlotForJob(jobId);
        return response(job);
    }

    private JobRequest findJob(Long jobId, Long collegeId) {
        return repository.findByIdAndCollegeId(jobId, collegeId)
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

}
