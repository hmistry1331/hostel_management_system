package com.example.hostel_managment.demo.college.service;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.auth.domain.UserRole;
import com.example.hostel_managment.demo.auth.repository.AppUserRepository;
import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.job.domain.JobRequest;
import com.example.hostel_managment.demo.job.repository.JobRequestRepository;
import com.example.hostel_managment.demo.worker.domain.Worker;
import com.example.hostel_managment.demo.worker.repository.WorkerRepository;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class CollegeBootstrap implements ApplicationRunner {
    private final CollegeRepository collegeRepository;
    private final AppUserRepository userRepository;
    private final WorkerRepository workerRepository;
    private final JobRequestRepository jobRepository;
    private final String systemHeadName;
    private final String systemHeadEmail;
    private final String systemHeadPassword;

    public CollegeBootstrap(CollegeRepository collegeRepository, AppUserRepository userRepository,
            WorkerRepository workerRepository, JobRequestRepository jobRepository,
            @Value("${app.system-head.name:}") String systemHeadName,
            @Value("${app.system-head.email:}") String systemHeadEmail,
            @Value("${app.system-head.password:}") String systemHeadPassword) {
        this.collegeRepository = collegeRepository;
        this.userRepository = userRepository;
        this.workerRepository = workerRepository;
        this.jobRepository = jobRepository;
        this.systemHeadName = systemHeadName.trim();
        this.systemHeadEmail = systemHeadEmail.trim().toLowerCase(Locale.ROOT);
        this.systemHeadPassword = systemHeadPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (systemHeadEmail.isBlank() && systemHeadPassword.isBlank() && systemHeadName.isBlank()) {
            return;
        }
        if (systemHeadEmail.isBlank() || systemHeadPassword.length() < 12 || systemHeadName.isBlank()) {
            throw new IllegalStateException(
                    "Configure SYSTEM_HEAD_NAME, SYSTEM_HEAD_EMAIL, and a SYSTEM_HEAD_PASSWORD of at least 12 characters");
        }

        College legacyCollege = collegeRepository.findByNameIgnoreCase("DAIICT")
                .orElseGet(() -> collegeRepository.save(new College("DAIICT", 0, 0, 0, 0)));
        userRepository.findAll().stream()
                .filter(user -> user.getRole() != UserRole.SYSTEM_HEAD && user.getCollege() == null)
                .forEach(user -> user.assignCollege(legacyCollege));
        workerRepository.findByCollegeIsNull().forEach(worker -> worker.assignCollege(legacyCollege));
        jobRepository.findByCollegeIsNull().forEach(job -> job.assignCollege(legacyCollege));

        List<AppUser> systemHeads = userRepository.findByRole(UserRole.SYSTEM_HEAD);
        if (systemHeads.size() > 1) {
            throw new IllegalStateException("More than one system-head account exists");
        }
        if (!systemHeads.isEmpty()) {
            if (!systemHeads.getFirst().getEmail().equalsIgnoreCase(systemHeadEmail)) {
                throw new IllegalStateException(
                        "A different system-head account already exists; update deployment configuration");
            }
            return;
        }
        if (userRepository.existsByEmailIgnoreCase(systemHeadEmail)) {
            throw new IllegalStateException("Configured system-head email is already used by another account");
        }
        userRepository.save(new AppUser(systemHeadName, systemHeadEmail,
                new BCryptPasswordEncoder().encode(systemHeadPassword), UserRole.SYSTEM_HEAD));
    }
}
