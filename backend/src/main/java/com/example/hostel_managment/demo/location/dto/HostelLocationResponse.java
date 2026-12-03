package com.example.hostel_managment.demo.location.dto;

import com.example.hostel_managment.demo.location.domain.HostelLocation;

public record HostelLocationResponse(Long id, String code, String name, String level,
        Long parentId, boolean hasChildren) {
    public static HostelLocationResponse from(HostelLocation location, boolean hasChildren) {
        return new HostelLocationResponse(location.getId(), location.getCode(), location.getName(),
                location.getLevelName(), location.getParent() == null ? null : location.getParent().getId(),
                hasChildren);
    }
}
