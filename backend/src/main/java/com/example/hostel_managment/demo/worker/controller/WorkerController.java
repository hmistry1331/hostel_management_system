package com.example.hostel_managment.demo.worker.controller;

import com.example.hostel_managment.demo.job.dto.JobResponse;
import com.example.hostel_managment.demo.worker.domain.PreferredLanguage;
import com.example.hostel_managment.demo.worker.domain.TradeCategory;
import com.example.hostel_managment.demo.worker.dto.CreateWorkerRequest;
import com.example.hostel_managment.demo.worker.dto.CreateStaffRequest;
import com.example.hostel_managment.demo.worker.dto.WorkerResponse;
import com.example.hostel_managment.demo.worker.dto.WorkerScheduleResponse;
import com.example.hostel_managment.demo.auth.service.AuthService;
import com.example.hostel_managment.demo.worker.service.WorkerService;
import com.example.hostel_managment.demo.auth.security.AuthenticatedUser;
import jakarta.validation.Valid;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDate;

@RestController
@RequestMapping("/api")
public class WorkerController {

    private final WorkerService service;
    private final AuthService authService;

    public WorkerController(WorkerService service, AuthService authService) {
        this.service = service;
        this.authService = authService;
    }

    @PostMapping("/admin/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<WorkerResponse> createStaff(@Valid @RequestBody CreateStaffRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(authService.createStaff(request, user.collegeId()));
    }

    @PostMapping("/admin/workers")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<WorkerResponse> register(@Valid @RequestBody CreateWorkerRequest request,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.register(request, user.collegeId()));
    }

    @GetMapping("/admin/workers/available")
    @PreAuthorize("hasRole('ADMIN')")
    public List<WorkerResponse> availableWorkers(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.availableWorkers(user.collegeId());
    }

    @GetMapping("/admin/workers")
    @PreAuthorize("hasRole('ADMIN')")
    public List<WorkerResponse> allWorkers(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.allWorkers(user.collegeId());
    }

    @PostMapping("/admin/jobs/{jobId}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public JobResponse assign(@PathVariable Long jobId, @RequestParam Long workerId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.assign(jobId, workerId, user.collegeId());
    }

    @PostMapping(value = "/admin/staff/import", consumes = "multipart/form-data")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> importStaffCsv(@RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal AuthenticatedUser user) {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV file is empty");
        }
        List<String> created = new ArrayList<>();
        List<String> errors = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            if (headerLine == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV file has no content");
            }
            String line;
            int row = 1;
            while ((line = reader.readLine()) != null) {
                row++;
                if (row == 2 && line.startsWith("\uFEFF")) {
                    line = line.substring(1);
                }
                line = line.trim();
                if (line.isBlank()) continue;
                String[] cols = parseCsvLine(line);
                if (cols.length < 9) {
                    errors.add("Row " + row + ": expected at least 9 columns, got " + cols.length);
                    continue;
                }
                try {
                    String name           = cols[0].trim();
                    String email          = cols[1].trim();
                    String password       = cols[2].trim();
                    TradeCategory trade   = TradeCategory.valueOf(cols[3].trim().toUpperCase());
                    int expYears          = Integer.parseInt(cols[4].trim());
                    String shiftStart     = cols[5].trim();
                    String shiftEnd       = cols[6].trim();
                    String workingDays    = cols[7].trim().replace('-', ',').replace(';', ',');
                    PreferredLanguage lang = PreferredLanguage.valueOf(cols[8].trim().toUpperCase());
                    CreateStaffRequest req = new CreateStaffRequest(name, email, password, trade,
                            expYears, true, shiftStart, shiftEnd, workingDays, 60, true, false, lang);
                    authService.createStaff(req, user.collegeId());
                    created.add(email);
                } catch (ResponseStatusException rse) {
                    errors.add("Row " + row + " (" + cols[1].trim() + "): " + rse.getReason());
                } catch (Exception ex) {
                    errors.add("Row " + row + ": " + ex.getMessage());
                }
            }
        } catch (ResponseStatusException rse) {
            throw rse;
        } catch (Exception ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not parse CSV: " + ex.getMessage());
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("created", created.size());
        result.put("failed", errors.size());
        result.put("createdEmails", created);
        result.put("errors", errors);
        HttpStatus status = errors.isEmpty() ? HttpStatus.CREATED : HttpStatus.MULTI_STATUS;
        return ResponseEntity.status(status).body(result);
    }

    @GetMapping("/worker/schedule/today")
    @PreAuthorize("hasRole('WORKER')")
    public List<WorkerScheduleResponse> today(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user.workerId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Worker profile is required");
        }
        return service.schedule(user.workerId(), LocalDate.now(), user.collegeId());
    }

    @GetMapping("/admin/schedule/today")
    @PreAuthorize("hasRole('ADMIN')")
    public List<WorkerScheduleResponse> adminToday(@AuthenticationPrincipal AuthenticatedUser user) {
        return service.supervisorSchedule(LocalDate.now(), user.collegeId());
    }

    private String[] parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch == ',' && !inQuotes) {
                fields.add(current.toString());
                current.setLength(0);
            } else {
                current.append(ch);
            }
        }
        fields.add(current.toString());
        return fields.toArray(new String[0]);
    }

}
