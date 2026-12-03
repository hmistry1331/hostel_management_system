package com.example.hostel_managment.demo.job.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.domain.LocationType;
import com.example.hostel_managment.demo.job.domain.JobStatus;
import com.example.hostel_managment.demo.job.dto.CreateJobRequest;
import com.example.hostel_managment.demo.job.repository.JobRequestRepository;
import com.example.hostel_managment.demo.location.domain.HostelLocation;
import com.example.hostel_managment.demo.location.repository.HostelLocationRepository;
import com.example.hostel_managment.demo.slot.service.TimeSlotService;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class JobRequestServiceTest {

    @Mock
    private JobRequestRepository repository;

    @Mock
    private TimeSlotService timeSlotService;

    @Mock
    private CollegeRepository collegeRepository;

    @Mock
    private HostelLocationRepository locationRepository;

    private JobRequestService service;

    @BeforeEach
    void setUp() {
        service = new JobRequestService(repository, timeSlotService, null, collegeRepository, locationRepository);
    }

    @Test
    void createsRoomComplaintWithNormalUrgencyByDefault() {
        College college = new College("Test College", 1, 0, 1, 1);
        ReflectionTestUtils.setField(college, "id", 1L);
        HostelLocation location = new HostelLocation(college, "R-204", "Room 204", "Room", null);
        ReflectionTestUtils.setField(location, "id", 44L);
        when(collegeRepository.findById(1L)).thenReturn(Optional.of(college));
        when(locationRepository.findByIdAndCollegeId(44L, 1L)).thenReturn(Optional.of(location));
        CreateJobRequest request = new CreateJobRequest(7L, 44L, "Broken fan", JobCategory.ELECTRICAL,
                null, "9999999999",
                "https://example.test/before.jpg");
        when(repository.save(any(JobRequest.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.create(request, 1L);

        assertEquals(7L, response.customerId());
        verify(repository).save(any(JobRequest.class));
    }

    @Test
    void rejectsRoomComplaintWithoutRoomNumber() {
        CreateJobRequest request = new CreateJobRequest(7L, 44L, "Broken fan", JobCategory.ELECTRICAL,
                null, null,
                "https://example.test/before.jpg");
        College college = new College("Test College", 1, 0, 1, 1);
        when(collegeRepository.findById(1L)).thenReturn(Optional.of(college));
        when(locationRepository.findByIdAndCollegeId(44L, 1L)).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class, () -> service.create(request, 1L));
    }

    @Test
    void onlyOwnerCanCancelComplaint() {
        JobRequest job = JobRequest.submitted(7L, "Broken fan", JobCategory.ELECTRICAL,
                LocationType.ROOM, "B", 2, "204", null, null,
                "https://example.test/before.jpg");
        job.assignCollege(testCollege());
        when(repository.findByIdAndCollegeIdForUpdate(10L, 1L)).thenReturn(Optional.of(job));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.cancel(10L, 8L, 1L));

        assertEquals(403, exception.getStatusCode().value());
    }

    @Test
    void unscheduleReturnsScheduledComplaintToAssigned() {
        JobRequest job = JobRequest.submitted(7L, "Broken fan", JobCategory.ELECTRICAL,
                LocationType.ROOM, "B", 2, "204", null, null,
                "https://example.test/before.jpg");
        job.assignTo(3L);
        job.schedule(8L);

        job.unschedule();

        assertEquals(JobStatus.ASSIGNED, job.getStatus());
        assertEquals(null, job.getScheduledSlotId());
    }

    @Test
    void confirmationAndRejectionAreSingleUse() {
        JobRequest confirmed = JobRequest.submitted(7L, "Broken fan", JobCategory.ELECTRICAL,
                LocationType.ROOM, "B", 2, "204", null, null,
                "https://example.test/before.jpg");
        confirmed.assignTo(3L);
        confirmed.schedule(8L);
        confirmed.start(3L);
        completeJob(confirmed);
        confirmed.confirmByStudent(7L);

        assertThrows(IllegalStateException.class, () -> confirmed.rejectByStudent(7L, "Still broken"));
    }

    @Test
    void studentConfirmationKeepsCompletedStatusForAdmin() {
        JobRequest job = assignedAndScheduledJob();
        job.start(3L);
        completeJob(job);

        job.confirmByStudent(7L);

        assertEquals(JobStatus.COMPLETED, job.getStatus());
    }

    @Test
    void studentRejectionChangesStatusToNotSolvedForAdmin() {
        JobRequest job = assignedAndScheduledJob();
        job.start(3L);
        completeJob(job);

        job.rejectByStudent(7L, "Still broken");

        assertEquals(JobStatus.NOT_SOLVED, job.getStatus());
    }

    private JobRequest assignedAndScheduledJob() {
        JobRequest job = JobRequest.submitted(7L, "Broken tap", JobCategory.PLUMBING,
                LocationType.ROOM, "B", 2, "204", null, null,
                "https://example.test/before.jpg");
        job.assignTo(3L);
        job.schedule(8L);
        return job;
    }

    private void completeJob(JobRequest job) {
        job.complete(3L, "https://example.test/after.jpg", "https://example.test/id.jpg");
    }

    private College testCollege() {
        College college = new College("Test College", 1, 0, 1, 1);
        ReflectionTestUtils.setField(college, "id", 1L);
        return college;
    }
}
