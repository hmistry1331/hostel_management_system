package com.example.hostel_managment.demo.location;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.example.hostel_managment.demo.auth.security.AuthenticatedUser;
import com.example.hostel_managment.demo.location.dto.HostelLocationResponse;
import com.example.hostel_managment.demo.location.service.HostelLocationService;

@RestController
@RequestMapping("/api/locations")
public class LocationController {
    private final HostelLocationService service;

    public LocationController(HostelLocationService service) {
        this.service = service;
    }

    @GetMapping
    public List<HostelLocationResponse> locations(@RequestParam(required = false) Long parentId,
            @AuthenticationPrincipal AuthenticatedUser user) {
        return service.children(user.collegeId(), parentId);
    }
}
