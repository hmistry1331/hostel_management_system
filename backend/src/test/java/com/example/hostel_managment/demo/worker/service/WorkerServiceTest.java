package com.example.hostel_managment.demo.worker.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.auth.domain.UserRole;
import com.example.hostel_managment.demo.job.repository.JobRequestRepository;
import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.domain.Urgency;
import com.example.hostel_managment.demo.job.service.JobAssignedEvent;
import com.example.hostel_managment.demo.auth.repository.AppUserRepository;
import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.location.domain.HostelLocation;
import com.example.hostel_managment.demo.worker.domain.PreferredLanguage;
import com.example.hostel_managment.demo.worker.domain.TradeCategory;
import com.example.hostel_managment.demo.worker.domain.Worker;
import com.example.hostel_managment.demo.worker.dto.CreateWorkerRequest;
import com.example.hostel_managment.demo.worker.repository.WorkerRepository;
import com.example.hostel_managment.demo.slot.service.TimeSlotService;
import java.util.Optional;
import java.util.List;
import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class WorkerServiceTest {

    @Mock
    private WorkerRepository workerRepository;

    @Mock
    private JobRequestRepository jobRepository;

    @Mock
    private TimeSlotService timeSlotService;

    @Mock
    private CollegeRepository collegeRepository;

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private WorkerService service;

    @BeforeEach
    void setUp() {
        service = new WorkerService(workerRepository, jobRepository, timeSlotService,
                null, null, collegeRepository, appUserRepository, eventPublisher);
    }

    @Test
    void registersWorkerForSupervisorManagedStaff() {
        CreateWorkerRequest request = new CreateWorkerRequest(null, "Ramesh Patel",
                TradeCategory.ELECTRICAL, 5, true, "10:00", "19:00", "MON,TUE,WED",
                false, true, PreferredLanguage.GUJARATI);
        College college = new College("Test College", 1, 0, 1, 1);
        ReflectionTestUtils.setField(college, "id", 1L);
        when(collegeRepository.findById(1L)).thenReturn(Optional.of(college));
        when(workerRepository.save(any(Worker.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.register(request, 1L);

        assertEquals("Ramesh Patel", response.name());
        assertEquals(TradeCategory.ELECTRICAL, response.tradeCategory());
        assertEquals(PreferredLanguage.GUJARATI, response.preferredLanguage());
        assertEquals(true, response.managedBySupervisor());
        verify(workerRepository).save(any(Worker.class));
    }

    @Test
    void rejectsAssignmentToUnavailableWorker() {
        Worker worker = new Worker(null, "Ramesh Patel", TradeCategory.ELECTRICAL, 5,
                false, "10:00", "19:00", "MON,TUE", true, false,
                PreferredLanguage.ENGLISH);
        when(workerRepository.findByIdAndCollegeId(4L, 1L)).thenReturn(Optional.of(worker));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.assign(10L, 4L, 1L));

        assertEquals(409, exception.getStatusCode().value());
    }

    @Test
    void listsAvailableAndUnavailableWorkersForCollege() {
        College college = new College("Test College", 1, 0, 1, 1);
        Worker available = new Worker(41L, college, "Available Worker", TradeCategory.ELECTRICAL, 2,
                true, "10:00", "19:00", "MON,TUE", 60, true, false,
                PreferredLanguage.ENGLISH);
        Worker unavailable = new Worker(42L, college, "Unavailable Worker", TradeCategory.PLUMBING, 3,
                false, "10:00", "19:00", "MON,TUE", 60, true, false,
                PreferredLanguage.ENGLISH);
        when(workerRepository.findByCollegeIdOrderByNameAsc(1L)).thenReturn(List.of(available, unavailable));

        var workers = service.allWorkers(1L);

        assertEquals(2, workers.size());
        assertTrue(workers.get(0).available());
        assertFalse(workers.get(1).available());
    }

    @Test
    void publishesAssignmentEventWithWorkerStudentAndLocationDetails() {
        College college = new College("Test College", 1, 0, 1, 1);
        ReflectionTestUtils.setField(college, "id", 1L);
        Worker worker = new Worker(42L, college, "Ramesh Patel", TradeCategory.ELECTRICAL, 5,
                true, "10:00", "19:00", "MON,TUE", 60, true, false,
                PreferredLanguage.ENGLISH);
        ReflectionTestUtils.setField(worker, "id", 4L);
        HostelLocation wing = new HostelLocation(college, "W-A", "Wing A", "Wing", null);
        HostelLocation floor = new HostelLocation(college, "W-A-F2", "Floor 2", "Floor", wing);
        HostelLocation room = new HostelLocation(college, "W-A-F2-R204", "Room 204", "Room", floor);
        JobRequest job = JobRequest.submittedAt(7L, "Broken fan", JobCategory.ELECTRICAL, college,
                room, Urgency.URGENT, "9999999999", null);
        ReflectionTestUtils.setField(job, "id", 10L);

        when(workerRepository.findByIdAndCollegeId(4L, 1L)).thenReturn(Optional.of(worker));
        when(jobRepository.findByIdAndCollegeId(10L, 1L)).thenReturn(Optional.of(job));
        when(appUserRepository.findById(42L)).thenReturn(Optional.of(new AppUser(
                "Ramesh Patel", "worker@example.test", "hash", UserRole.WORKER, college)));
        when(appUserRepository.findById(7L)).thenReturn(Optional.of(new AppUser(
                "Student Name", "student@example.test", "hash", UserRole.STUDENT, college)));

        service.assign(10L, 4L, 1L);

        ArgumentCaptor<JobAssignedEvent> eventCaptor = ArgumentCaptor.forClass(JobAssignedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        JobAssignedEvent event = eventCaptor.getValue();
        assertEquals("JOB_ASSIGNED", event.event());
        assertEquals("worker@example.test", event.workerEmail());
        assertEquals("Student Name", event.studentName());
        assertEquals("Wing A", event.wing());
        assertEquals("Floor 2", event.floor());
        assertEquals("Room 204", event.room());
        assertEquals("Wing A / Floor 2 / Room 204", event.locationPath());
    }

    @Test
    void rejectsWorkerProfileLinkedToAccountOutsideTheCollege() {
        CreateWorkerRequest request = new CreateWorkerRequest(42L, "Ramesh Patel",
                TradeCategory.ELECTRICAL, 5, true, "10:00", "19:00", "MON,TUE,WED",
                false, true, PreferredLanguage.GUJARATI);
        College college = new College("Test College", 1, 0, 1, 1);
        when(collegeRepository.findById(1L)).thenReturn(Optional.of(college));
        when(appUserRepository.findById(42L)).thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.register(request, 1L));

        assertEquals(404, exception.getStatusCode().value());
    }
}
