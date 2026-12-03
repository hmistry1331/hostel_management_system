package com.example.hostel_managment.demo.college.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.location.domain.HostelLocation;
import com.example.hostel_managment.demo.location.repository.HostelLocationRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class CollegeImportServiceTest {
    @Mock
    private CollegeRepository collegeRepository;

    @Mock
    private HostelLocationRepository locationRepository;

    @Test
    void previewAcceptsFourRequiredColumnsAndDoesNotSave() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);

        var result = service.preview(csv("College Name,Number of Wings,Number of Floors,Number of Rooms\n"
                + "DAIICT,2,3,20\n"));

        assertTrue(result.valid());
        assertEquals(1, result.rowCount());
        verify(collegeRepository, never()).save(any(College.class));
        verify(locationRepository, never()).save(any(HostelLocation.class));
    }

    @Test
    void importsOptionalSubwingsAndGeneratesTheirNumericLabels() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);
        when(collegeRepository.save(any(College.class))).thenAnswer(invocation -> {
            College college = invocation.getArgument(0);
            ReflectionTestUtils.setField(college, "id", 1L);
            return college;
        });
        when(locationRepository.findByCollegeId(1L)).thenReturn(List.of());
        when(locationRepository.save(any(HostelLocation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.importCsv(csv("College Name,Number of Wings,Number of Floors,Number of Rooms,Number of Subwings\n"
                + "DAIICT,1,1,2,3\n"));

        ArgumentCaptor<HostelLocation> saved = ArgumentCaptor.forClass(HostelLocation.class);
        verify(locationRepository, org.mockito.Mockito.times(13)).save(saved.capture());
        Set<String> subwingNames = saved.getAllValues().stream()
                .filter(location -> location.getLevelName().equals("Subwing"))
                .map(HostelLocation::getName).collect(Collectors.toSet());
        assertEquals(Set.of("A1", "A2", "A3"), subwingNames);
        assertTrue(saved.getAllValues().stream()
                .filter(location -> location.getLevelName().equals("Subwing"))
                .allMatch(location -> location.getParent().getName().equals("Wing A")));
        assertTrue(result.valid());
        assertEquals(1, result.importedCount());
    }

    @Test
    void importsSupervisorEmailForTheCollegeRoster() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);
        when(collegeRepository.save(any(College.class))).thenAnswer(invocation -> {
            College college = invocation.getArgument(0);
            ReflectionTestUtils.setField(college, "id", 1L);
            return college;
        });
        when(locationRepository.findByCollegeId(1L)).thenReturn(List.of());
        when(locationRepository.save(any(HostelLocation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.importCsv(csv("College Name,Number of Wings,Number of Floors,Number of Rooms,Supervisor Email\n"
                + "DAIICT,1,1,1,Supervisor@Example.edu\n"));

        ArgumentCaptor<College> saved = ArgumentCaptor.forClass(College.class);
        verify(collegeRepository).save(saved.capture());
        assertTrue(result.valid());
        assertEquals("supervisor@example.edu", saved.getValue().getSupervisorEmail());
    }

    @Test
    void rejectsDuplicateSupervisorEmailsInTheImport() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);

        var result = service.preview(csv("College Name,Number of Wings,Number of Floors,Number of Rooms,Supervisor Email\n"
                + "College A,1,1,1,supervisor@example.edu\n"
                + "College B,1,1,1,SUPERVISOR@example.edu\n"));

        assertTrue(!result.valid());
        assertTrue(result.errors().stream().anyMatch(error -> error.contains("assigned to multiple colleges")));
        verify(collegeRepository, never()).save(any(College.class));
    }

    @Test
    void blankSupervisorEmailLeavesExistingRosterValueUnchanged() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);
        College existing = new College("DAIICT", 1, 1, 1, 1);
        existing.setSupervisorEmail("supervisor@example.edu");
        existing.markRegistered();
        ReflectionTestUtils.setField(existing, "id", 1L);
        when(collegeRepository.findAll()).thenReturn(List.of(existing));
        when(collegeRepository.save(any(College.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(locationRepository.findByCollegeId(1L)).thenReturn(List.of());
        when(locationRepository.save(any(HostelLocation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.importCsv(csv("College Name,Number of Wings,Number of Floors,Number of Rooms,Number of Subwings,Supervisor Email\n"
                + "DAIICT,1,1,1,1,\n"));

        assertTrue(result.valid());
        assertEquals("supervisor@example.edu", existing.getSupervisorEmail());
    }

    @Test
    void addingSubwingsReparentsExistingFloorsWithoutOrphaningTheHierarchy() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);
        College college = new College("DAIICT", 1, 0, 1, 1);
        college.markRegistered();
        ReflectionTestUtils.setField(college, "id", 1L);
        HostelLocation wing = new HostelLocation(college, "W-A", "Wing A", "Wing", null);
        HostelLocation floor = new HostelLocation(college, "W-A-F1", "Floor 1", "Floor", wing);
        HostelLocation room = new HostelLocation(college, "W-A-F1-R1", "Room 1", "Room", floor);
        ReflectionTestUtils.setField(wing, "id", 1L);
        ReflectionTestUtils.setField(floor, "id", 2L);
        ReflectionTestUtils.setField(room, "id", 3L);
        when(collegeRepository.findAll()).thenReturn(List.of(college));
        when(collegeRepository.save(any(College.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(locationRepository.findByCollegeId(1L)).thenReturn(List.of(wing, floor, room));
        when(locationRepository.save(any(HostelLocation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = service.importCsv(csv("College Name,Number of Wings,Number of Floors,Number of Rooms,Number of Subwings\n"
                + "DAIICT,1,1,1,2\n"));

        assertTrue(result.valid());
        assertEquals("A1", floor.getParent().getName());
        assertEquals(floor, room.getParent());
    }

    @Test
    void invalidCountsAreReportedWithoutSavingAnything() {
        CollegeImportService service = new CollegeImportService(collegeRepository, locationRepository);

        var result = service.importCsv(csv("College Name,Number of Wings,Number of Floors,Number of Rooms\n"
                + "DAIICT,0,3,-2\n"));

        assertTrue(!result.valid());
        assertTrue(result.errors().size() >= 1);
        verify(collegeRepository, never()).save(any(College.class));
        verify(locationRepository, never()).save(any(HostelLocation.class));
    }

    private MockMultipartFile csv(String content) {
        return new MockMultipartFile("file", "colleges.csv", "text/csv",
                content.getBytes(StandardCharsets.UTF_8));
    }
}
