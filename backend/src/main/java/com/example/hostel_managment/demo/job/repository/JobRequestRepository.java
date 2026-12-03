package com.example.hostel_managment.demo.job.repository;

import com.example.hostel_managment.demo.job.domain.JobCategory;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.domain.JobStatus;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface JobRequestRepository extends JpaRepository<JobRequest, Long> {

    List<JobRequest> findAllByOrderByCreatedAtDesc();

    List<JobRequest> findByCollegeIsNull();

    List<JobRequest> findByCollegeIdOrderByCreatedAtDesc(Long collegeId);

    List<JobRequest> findByCustomerIdAndCollegeIdOrderByCreatedAtDesc(Long customerId, Long collegeId);

    List<JobRequest> findByWorkerIdAndCollegeIdAndStatusInOrderByCreatedAtDesc(
            Long workerId, Long collegeId, Collection<JobStatus> statuses);

    java.util.Optional<JobRequest> findByIdAndWorkerIdAndCollegeId(Long id, Long workerId, Long collegeId);

    java.util.Optional<JobRequest> findByIdAndCollegeId(Long id, Long collegeId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select job from JobRequest job where job.id = :id and job.college.id = :collegeId")
    java.util.Optional<JobRequest> findByIdAndCollegeIdForUpdate(
            @Param("id") Long id, @Param("collegeId") Long collegeId);

    List<JobRequest> findByWorkerIdAndCollegeIdAndStatusInAndScheduledSlotIdIsNullOrderByCreatedAtDesc(
            Long workerId, Long collegeId, Collection<JobStatus> statuses);

    List<JobRequest> findByLocation_IdAndCollegeIdAndCategoryAndStatusInOrderByUrgencyDescCreatedAtAsc(
            Long locationId, Long collegeId, JobCategory category,
            Collection<JobStatus> statuses);
}
