package com.example.hostel_managment.demo.auth.service;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.auth.domain.UserRole;
import com.example.hostel_managment.demo.auth.dto.AuthResponse;
import com.example.hostel_managment.demo.auth.dto.LoginRequest;
import com.example.hostel_managment.demo.auth.dto.SignupRequest;
import com.example.hostel_managment.demo.auth.dto.SignupResponse;
import com.example.hostel_managment.demo.auth.repository.AppUserRepository;
import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.auth.security.JwtTokenService;
import com.example.hostel_managment.demo.worker.domain.Worker;
import com.example.hostel_managment.demo.worker.repository.WorkerRepository;
import com.example.hostel_managment.demo.worker.dto.CreateStaffRequest;
import com.example.hostel_managment.demo.worker.dto.WorkerResponse;
import com.example.hostel_managment.demo.slot.service.SlotGenerationService;
import java.time.LocalDate;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.beans.factory.annotation.Value;

@Service
public class AuthService {
    private final AppUserRepository repository;
    private final CollegeRepository collegeRepository;
    private final WorkerRepository workerRepository;
    private final JwtTokenService tokenService;
    private final String universityEmailDomain;
    private final SlotGenerationService slotGenerationService;
    private final SupervisorVerificationEmailService verificationEmailService;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final Clock clock;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Duration EMAIL_VERIFICATION_TTL = Duration.ofHours(24);

    public AuthService(AppUserRepository repository, WorkerRepository workerRepository,
            CollegeRepository collegeRepository, JwtTokenService tokenService,
            @Value("${app.auth.university-email-domain:}") String universityEmailDomain,
            SlotGenerationService slotGenerationService,
            SupervisorVerificationEmailService verificationEmailService, Clock clock) {
        this.repository = repository;
        this.collegeRepository = collegeRepository;
        this.workerRepository = workerRepository;
        this.tokenService = tokenService;
        this.universityEmailDomain = universityEmailDomain.trim().toLowerCase(Locale.ROOT);
        this.slotGenerationService = slotGenerationService;
        this.verificationEmailService = verificationEmailService;
        this.clock = clock;
    }

    @Transactional
    public SignupResponse signup(SignupRequest request) {
        String email = normalize(request.email());
        if (!universityEmailDomain.isBlank()
                && !email.endsWith("@" + universityEmailDomain)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Signup is restricted to university email addresses");
        }
        UserRole role = request.role() == null ? UserRole.STUDENT : request.role();
        if (role != UserRole.STUDENT && role != UserRole.ADMIN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Public signup is only available for students and supervisors");
        }
        College college = collegeRepository.findById(request.collegeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Select a college registered by the system head"));
        if (!college.isRegistered()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Select a college registered by the system head");
        }
        if (role == UserRole.ADMIN && (college.getSupervisorEmail() == null
                || !email.equals(normalize(college.getSupervisorEmail())))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Supervisor email and selected college must match the system-head roster");
        }
        AppUser existingUser = repository.findByEmailIgnoreCase(email).orElse(null);
        if (existingUser != null) {
            if (role == UserRole.ADMIN && existingUser.getRole() == UserRole.ADMIN
                    && !existingUser.isEmailVerified()
                    && existingUser.getCollege() != null
                    && existingUser.getCollege().getId().equals(college.getId())
                    && passwordEncoder.matches(request.password(), existingUser.getPasswordHash())) {
                sendVerificationLink(existingUser);
                return new SignupResponse(null, true,
                        "A fresh confirmation link was sent. Check your email before signing in.");
            }
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "An account with this email already exists");
        }
        AppUser user = new AppUser(request.name().trim(), email,
                passwordEncoder.encode(request.password()), role, college);
        String verificationToken = role == UserRole.ADMIN ? prepareVerificationToken(user) : null;
        user = repository.save(user);
        if (role == UserRole.ADMIN) {
            verificationEmailService.sendVerificationLink(user, verificationToken);
        }
        if (role == UserRole.ADMIN) {
            return new SignupResponse(null, true,
                    "Supervisor account created. Check your email for a confirmation link before signing in. "
                            + "If it expires, submit signup again with the same details to receive a new link.");
        }
        return new SignupResponse(response(user), false, null);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        AppUser user = repository.findByEmailIgnoreCase(normalize(request.email()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        if (user.getRole() == UserRole.ADMIN && !user.isEmailVerified()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Confirm your email using the link we sent before signing in");
        }
        if (user.getRole() != UserRole.SYSTEM_HEAD && user.getCollege() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This account is not associated with a registered college");
        }
        if (user.getRole() != UserRole.SYSTEM_HEAD && !user.getCollege().isRegistered()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Your college has not been registered by the system head yet");
        }

        return response(user);
    }

    @Transactional
    public void verifyEmail(String token) {
        String tokenHash = hashVerificationToken(token);
        AppUser user = repository.findByEmailVerificationTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Confirmation link is invalid or has expired"));
        if (!user.verifyEmail(Instant.now(clock))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Confirmation link is invalid or has expired");
        }
    }

    @Transactional
    public WorkerResponse createStaff(CreateStaffRequest request, Long collegeId) {
        College college = collegeRepository.findById(collegeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Supervisor college is not configured"));
        String email = normalize(request.email());
        if (repository.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        AppUser user = repository.save(new AppUser(request.name().trim(), email,
                passwordEncoder.encode(request.password()), UserRole.WORKER, college));
        Worker worker = workerRepository.save(new Worker(user.getId(), college, user.getName(),
                request.tradeCategory(), request.experienceYears(), request.available(),
                request.shiftStart(), request.shiftEnd(), request.workingDays(),
                request.slotDurationMinutes(),
                request.hasSmartphone(), request.managedBySupervisor(), request.preferredLanguage()));
        LocalDate today = LocalDate.now(clock);
        slotGenerationService.generateForWorker(worker.getId(), today, today.plusDays(13));
        return WorkerResponse.from(worker);
    }

    private AuthResponse response(AppUser user) {
        Long workerId = workerRepository.findByUserId(user.getId()).map(Worker::getId).orElse(null);
        return new AuthResponse(tokenService.create(user, workerId), user.getId(), workerId,
                user.getName(), user.getEmail(), user.getRole(),
                user.getCollege() == null ? null : user.getCollege().getId(),
                user.getCollege() == null ? null : user.getCollege().getName());
    }

    private String normalize(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String generateVerificationToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private void sendVerificationLink(AppUser user) {
        String token = prepareVerificationToken(user);
        repository.save(user);
        verificationEmailService.sendVerificationLink(user, token);
    }

    private String prepareVerificationToken(AppUser user) {
        String token = generateVerificationToken();
        user.requireEmailVerification(hashVerificationToken(token),
                Instant.now(clock).plus(EMAIL_VERIFICATION_TTL));
        return token;
    }

    private String hashVerificationToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}
