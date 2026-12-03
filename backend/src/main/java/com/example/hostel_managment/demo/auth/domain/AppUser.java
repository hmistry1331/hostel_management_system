package com.example.hostel_managment.demo.auth.domain;

import com.example.hostel_managment.demo.college.domain.College;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "app_users")
public class AppUser {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "college_id")
    private College college;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "email_verified", nullable = false, columnDefinition = "boolean default true")
    private boolean emailVerified = true;

    @Column(name = "email_verification_token_hash", length = 64, unique = true)
    private String emailVerificationTokenHash;

    @Column(name = "email_verification_expires_at")
    private Instant emailVerificationExpiresAt;

    protected AppUser() {
    }

    public AppUser(String name, String email, String passwordHash, UserRole role) {
        this(name, email, passwordHash, role, null);
    }

    public AppUser(String name, String email, String passwordHash, UserRole role, College college) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.college = college;
    }

    public void assignCollege(College college) {
        this.college = college;
    }

    public void requireEmailVerification(String tokenHash, Instant expiresAt) {
        emailVerified = false;
        emailVerificationTokenHash = tokenHash;
        emailVerificationExpiresAt = expiresAt;
    }

    public boolean verifyEmail(Instant now) {
        if (emailVerified || emailVerificationTokenHash == null
                || emailVerificationExpiresAt == null || !now.isBefore(emailVerificationExpiresAt)) {
            return false;
        }
        emailVerified = true;
        emailVerificationTokenHash = null;
        emailVerificationExpiresAt = null;
        return true;
    }

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public UserRole getRole() {
        return role;
    }

    public College getCollege() {
        return college;
    }

    public boolean isEmailVerified() {
        return emailVerified;
    }
}
