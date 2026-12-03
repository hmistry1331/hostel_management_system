package com.example.hostel_managment.demo.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.auth.domain.UserRole;
import com.example.hostel_managment.demo.auth.dto.LoginRequest;
import com.example.hostel_managment.demo.auth.dto.SignupRequest;
import com.example.hostel_managment.demo.auth.repository.AppUserRepository;
import com.example.hostel_managment.demo.auth.security.JwtTokenService;
import com.example.hostel_managment.demo.auth.service.SupervisorVerificationEmailService;
import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.slot.service.SlotGenerationService;
import com.example.hostel_managment.demo.worker.repository.WorkerRepository;
import java.time.Clock;
import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Optional;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock
    private AppUserRepository userRepository;

    @Mock
    private WorkerRepository workerRepository;

    @Mock
    private CollegeRepository collegeRepository;

    @Mock
    private JwtTokenService tokenService;

    @Mock
    private SlotGenerationService slotGenerationService;

    @Mock
    private SupervisorVerificationEmailService verificationEmailService;

    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(userRepository, workerRepository, collegeRepository, tokenService,
                "", slotGenerationService, verificationEmailService, Clock.systemUTC());
    }

    @Test
    void rejectsSignupForACollegeNotRegisteredByTheSystemHead() {
        College college = new College("Pending College", 1, 0, 1, 1);
        ReflectionTestUtils.setField(college, "id", 5L);
        when(collegeRepository.findById(5L)).thenReturn(Optional.of(college));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.signup(signup(5L, UserRole.STUDENT)));

        assertEquals(400, exception.getStatusCode().value());
        verify(userRepository, never()).save(any(AppUser.class));
    }

    @Test
    void registersSupervisorInTheSelectedRegisteredCollege() {
        College college = new College("Registered College", 1, 0, 1, 1);
        college.setSupervisorEmail("supervisor@example.test");
        college.markRegistered();
        ReflectionTestUtils.setField(college, "id", 9L);
        when(collegeRepository.findById(9L)).thenReturn(Optional.of(college));
        when(userRepository.findByEmailIgnoreCase("supervisor@example.test")).thenReturn(Optional.empty());
        when(userRepository.save(any(AppUser.class))).thenAnswer(invocation -> {
            AppUser user = invocation.getArgument(0);
            ReflectionTestUtils.setField(user, "id", 7L);
            return user;
        });

        var response = service.signup(signup(9L, UserRole.ADMIN));

        assertTrue(response.verificationRequired());
        assertEquals(null, response.auth());
        assertEquals("supervisor@example.test", captureSavedUser().getEmail());
        verify(verificationEmailService).sendVerificationLink(any(AppUser.class), anyString());
        verify(tokenService, never()).create(any(AppUser.class), isNull());
    }

    @Test
    void rejectsSupervisorSignupWhenEmailDoesNotMatchTheSelectedCollegeRoster() {
        College college = new College("Registered College", 1, 0, 1, 1);
        college.setSupervisorEmail("other-supervisor@example.test");
        college.markRegistered();
        ReflectionTestUtils.setField(college, "id", 9L);
        when(collegeRepository.findById(9L)).thenReturn(Optional.of(college));
        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.signup(signup(9L, UserRole.ADMIN)));

        assertEquals(403, exception.getStatusCode().value());
        verify(userRepository, never()).save(any(AppUser.class));
        verify(verificationEmailService, never()).sendVerificationLink(any(AppUser.class), anyString());
    }

    @Test
    void verifiesSupervisorEmailUsingTheStoredTokenHash() throws Exception {
        College college = new College("Registered College", 1, 0, 1, 1);
        college.setSupervisorEmail("supervisor@example.test");
        college.markRegistered();
        ReflectionTestUtils.setField(college, "id", 9L);
        when(collegeRepository.findById(9L)).thenReturn(Optional.of(college));
        when(userRepository.findByEmailIgnoreCase("supervisor@example.test")).thenReturn(Optional.empty());
        when(userRepository.save(any(AppUser.class))).thenAnswer(invocation -> {
            AppUser user = invocation.getArgument(0);
            ReflectionTestUtils.setField(user, "id", 7L);
            return user;
        });

        service.signup(signup(9L, UserRole.ADMIN));
        ArgumentCaptor<String> tokenCaptor = ArgumentCaptor.forClass(String.class);
        verify(verificationEmailService).sendVerificationLink(any(AppUser.class), tokenCaptor.capture());
        String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(tokenCaptor.getValue().getBytes(StandardCharsets.UTF_8)));
        AppUser pendingUser = captureSavedUser();
        when(userRepository.findByEmailVerificationTokenHash(hash)).thenReturn(Optional.of(pendingUser));

        service.verifyEmail(tokenCaptor.getValue());

        assertTrue(pendingUser.isEmailVerified());
    }

    @Test
    void resendsConfirmationWhenUnverifiedSupervisorRepeatsSignupWithTheSameCredentials() {
        College college = new College("Registered College", 1, 0, 1, 1);
        college.setSupervisorEmail("supervisor@example.test");
        college.markRegistered();
        ReflectionTestUtils.setField(college, "id", 9L);
        AppUser pendingUser = new AppUser("Supervisor", "supervisor@example.test",
                new BCryptPasswordEncoder().encode("secure-password-123"), UserRole.ADMIN, college);
        pendingUser.requireEmailVerification("old-token-hash", Instant.now().minusSeconds(1));
        when(collegeRepository.findById(9L)).thenReturn(Optional.of(college));
        when(userRepository.findByEmailIgnoreCase("supervisor@example.test"))
                .thenReturn(Optional.of(pendingUser));

        var response = service.signup(signup(9L, UserRole.ADMIN));

        assertTrue(response.verificationRequired());
        verify(userRepository).save(pendingUser);
        verify(verificationEmailService).sendVerificationLink(any(AppUser.class), anyString());
    }

    @Test
    void preventsUnverifiedSupervisorFromLoggingIn() {
        AppUser pendingUser = new AppUser("Supervisor", "supervisor@example.test",
                new BCryptPasswordEncoder().encode("secure-password-123"), UserRole.ADMIN,
                new College("Registered College", 1, 0, 1, 1));
        pendingUser.requireEmailVerification("pending-hash", Instant.now().plusSeconds(3600));
        when(userRepository.findByEmailIgnoreCase("supervisor@example.test"))
                .thenReturn(Optional.of(pendingUser));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.login(new LoginRequest("supervisor@example.test", "secure-password-123")));

        assertEquals(403, exception.getStatusCode().value());
        verify(tokenService, never()).create(any(AppUser.class), isNull());
    }

    private AppUser captureSavedUser() {
        ArgumentCaptor<AppUser> userCaptor = ArgumentCaptor.forClass(AppUser.class);
        verify(userRepository).save(userCaptor.capture());
        return userCaptor.getValue();
    }

    private SignupRequest signup(Long collegeId, UserRole role) {
        return new SignupRequest("Supervisor", "supervisor@example.test",
                "secure-password-123", collegeId, role);
    }
}
