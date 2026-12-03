package com.example.hostel_managment.demo.auth.repository;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.auth.domain.UserRole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByEmailIgnoreCase(String email);
    Optional<AppUser> findByEmailVerificationTokenHash(String tokenHash);
    boolean existsByEmailIgnoreCase(String email);
    List<AppUser> findByRole(UserRole role);
}
