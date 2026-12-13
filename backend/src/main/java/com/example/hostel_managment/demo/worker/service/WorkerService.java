package com.example.hostel_managment.demo.worker.service;

import com.example.hostel_managment.demo.auth.domain.UserRole;
import com.example.hostel_managment.demo.auth.repository.AppUserRepository;
import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.dto.JobResponse;
import com.example.hostel_managment.demo.job.repository.JobRequestRepository;
import com.example.hostel_managment.demo.job.service.JobAssignedEvent;
import com.example.hostel_managment.demo.location.domain.HostelLocation;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.worker.domain.Worker;
import com.example.hostel_managment.demo.worker.dto.CreateWorkerRequest;
import com.example.hostel_managment.demo.worker.dto.WorkerResponse;
import com.example.hostel_managment.demo.worker.repository.WorkerRepository;
import com.example.hostel_managment.demo.slot.service.TimeSlotService;
import com.example.hostel_managment.demo.slot.service.SlotGenerationService;
import com.example.hostel_managment.demo.worker.dto.WorkerScheduleResponse;
import com.example.hostel_managment.demo.slot.repository.TimeSlotRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.annotation.Autowired;

@Service
public class WorkerService {

    private final WorkerRepository workerRepository;
    private final JobRequestRepository jobRepository;
    private final TimeSlotService timeSlotService;
    private final SlotGenerationService slotGenerationService;
    private final TimeSlotRepository slotRepository;
    private final CollegeRepository collegeRepository;
    private final AppUserRepository appUserRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Autowired
    public WorkerService(WorkerRepository workerRepository, JobRequestRepository jobRepository,
            TimeSlotService timeSlotService, SlotGenerationService slotGenerationService,
            TimeSlotRepository slotRepository, CollegeRepository collegeRepository,
            AppUserRepository appUserRepository, ApplicationEventPublisher eventPublisher) {
        this.workerRepository = workerRepository;
        this.jobRepository = jobRepository;
        this.timeSlotService = timeSlotService;
        this.slotGenerationService = slotGenerationService;
        this.slotRepository = slotRepository;
        this.collegeRepository = collegeRepository;
        this.appUserRepository = appUserRepository;
        this.eventPublisher = eventPublisher;
    }

    public WorkerService(WorkerRepository workerRepository, JobRequestRepository jobRepository,
            TimeSlotService timeSlotService, SlotGenerationService slotGenerationService,
            TimeSlotRepository slotRepository, CollegeRepository collegeRepository,
            AppUserRepository appUserRepository) {
        this(workerRepository, jobRepository, timeSlotService, slotGenerationService,
                slotRepository, collegeRepository, appUserRepository, null);
    }

    public WorkerService(WorkerRepository workerRepository, JobRequestRepository jobRepository,
            TimeSlotService timeSlotService) {
        this(workerRepository, jobRepository, timeSlotService, null, null, null, null, null);
    }

    @Transactional
    public WorkerResponse register(CreateWorkerRequest request, Long collegeId) {
        var college = collegeRepository.findById(collegeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Supervisor college is not configured"));
        if (request.userId() != null) {
            var user = appUserRepository == null ? null : appUserRepository.findById(request.userId())
                    .filter(account -> account.getRole() == UserRole.WORKER
                            && account.getCollege() != null
                            && account.getCollege().getId().equals(collegeId))
                    .orElse(null);
            if (user == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Worker account not found in your college");
            }
            if (workerRepository.findByUserId(request.userId()).isPresent()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Worker profile already exists for this account");
            }
        }
        Worker worker = new Worker(request.userId(), college, request.name(), request.tradeCategory(),
                request.experienceYears(), request.available(), request.shiftStart(),
                request.shiftEnd(), request.workingDays(), request.slotDurationMinutes(),
                request.hasSmartphone(),
                request.managedBySupervisor(), request.preferredLanguage());
        Worker saved = workerRepository.save(worker);
        if (slotGenerationService != null && saved.getId() != null) {
            slotGenerationService.generateForWorker(saved.getId(), LocalDate.now(), LocalDate.now().plusDays(13));
        }
        return WorkerResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<WorkerResponse> availableWorkers(Long collegeId) {
        return workerRepository.findByCollegeIdAndAvailableTrueOrderByNameAsc(collegeId).stream()
                .map(WorkerResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<WorkerResponse> allWorkers(Long collegeId) {
        return workerRepository.findByCollegeIdOrderByNameAsc(collegeId).stream()
                .map(WorkerResponse::from).toList();
    }

    @Transactional
    public JobResponse assign(Long jobId, Long workerId, Long collegeId) {
        Worker worker = workerRepository.findByIdAndCollegeId(workerId, collegeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Worker not found"));
        if (!worker.isAvailable()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Worker is not available");
        }
        JobRequest job = jobRepository.findByIdAndCollegeId(jobId, collegeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Complaint not found"));
        try {
            job.assignTo(worker.getId());
            timeSlotService.releaseSlotForJob(jobId);
        } catch (IllegalStateException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, exception.getMessage(), exception);
        }
        publishAssignmentEvent(job, worker, collegeId);
        return JobResponse.from(job);
    }

    private void publishAssignmentEvent(JobRequest job, Worker worker, Long collegeId) {
        if (eventPublisher == null) {
            return;
        }

        AppUser workerAccount = worker.getUserId() == null ? null : appUserRepository.findById(worker.getUserId())
                .filter(account -> account.getRole() == UserRole.WORKER
                        && account.getCollege() != null
                        && Objects.equals(account.getCollege().getId(), collegeId))
                .orElse(null);
        AppUser studentAccount = appUserRepository.findById(job.getCustomerId())
                .filter(account -> account.getRole() == UserRole.STUDENT
                        && account.getCollege() != null
                        && Objects.equals(account.getCollege().getId(), collegeId))
                .orElse(null);

        String wing = null;
        String subwing = null;
        String block = job.getLocation() == null ? job.getBlock() : null;
        String floor = job.getLocation() == null && job.getFloor() != null
                ? "Floor " + job.getFloor() : null;
        String room = job.getLocation() == null ? job.getRoomNumber() : null;
        for (HostelLocation location = job.getLocation(); location != null; location = location.getParent()) {
            String level = location.getLevelName().toLowerCase(Locale.ROOT);
            switch (level) {
                case "wing" -> wing = location.getName();
                case "subwing" -> subwing = location.getName();
                case "block", "building" -> block = location.getName();
                case "floor" -> floor = location.getName();
                case "room" -> room = location.getName();
                default -> {
                }
            }
        }

        eventPublisher.publishEvent(new JobAssignedEvent(
                "JOB_ASSIGNED",
                job.getId(),
                worker.getName(),
                workerAccount == null ? null : workerAccount.getEmail(),
                studentAccount == null ? null : studentAccount.getName(),
                job.getProblemDescription(),
                job.getCategory().name(),
                job.getUrgency().name(),
                job.getLocationPath(),
                wing,
                subwing,
                block,
                floor,
                room,
                job.getContactNumber()));
    }

    @Transactional(readOnly = true)
    public List<WorkerScheduleResponse> schedule(Long workerId, LocalDate date, Long collegeId) {
        if (slotRepository == null) {
            return List.of();
        }
        List<WorkerScheduleResponse> schedule = slotRepository
                .findByWorkerIdAndSlotDateBetweenAndBookedTrueOrderBySlotDateAscStartTimeAsc(
                workerId, date, date).stream()
                .map(slot -> jobRepository.findByIdAndWorkerIdAndCollegeId(slot.getJobId(), workerId, collegeId)
                        .map(job -> WorkerScheduleResponse.from(slot, job)).orElse(null))
                .filter(java.util.Objects::nonNull)
                .collect(java.util.stream.Collectors.toCollection(java.util.ArrayList::new));
        schedule.addAll(jobRepository
                .findByWorkerIdAndCollegeIdAndStatusInAndScheduledSlotIdIsNullOrderByCreatedAtDesc(
                        workerId, collegeId, List.of(com.example.hostel_managment.demo.job.domain.JobStatus.ASSIGNED,
                                com.example.hostel_managment.demo.job.domain.JobStatus.NOT_SOLVED))
                .stream()
                .map(WorkerScheduleResponse::fromAssignedJob)
                .toList());
        return schedule;
    }

    @Transactional(readOnly = true)
    public List<WorkerScheduleResponse> supervisorSchedule(LocalDate date, Long collegeId) {
        return workerRepository.findByCollegeId(collegeId).stream()
                .flatMap(worker -> schedule(worker.getId(), date, collegeId).stream()).toList();
    }
}
