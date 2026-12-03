package com.example.hostel_managment.demo.college.service;

import com.example.hostel_managment.demo.college.domain.College;
import com.example.hostel_managment.demo.college.repository.CollegeRepository;
import com.example.hostel_managment.demo.location.domain.HostelLocation;
import com.example.hostel_managment.demo.location.dto.CollegeImportResponse;
import com.example.hostel_managment.demo.location.repository.HostelLocationRepository;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CollegeImportService {
    private static final long MAX_IMPORT_BYTES = 5 * 1024 * 1024;
    private static final long MAX_LOCATIONS_PER_COLLEGE = 10_000;
    private static final List<String> REQUIRED_HEADERS =
            List.of("college name", "number of wings", "number of floors", "number of rooms");
    private static final Set<String> OPTIONAL_HEADERS = Set.of("number of subwings", "supervisor email");

    private final CollegeRepository collegeRepository;
    private final HostelLocationRepository locationRepository;

    public CollegeImportService(CollegeRepository collegeRepository,
            HostelLocationRepository locationRepository) {
        this.collegeRepository = collegeRepository;
        this.locationRepository = locationRepository;
    }

    @Transactional(readOnly = true)
    public CollegeImportResponse preview(MultipartFile file) {
        return analyze(file, false);
    }

    @Transactional
    public CollegeImportResponse importCsv(MultipartFile file) {
        return analyze(file, true);
    }

    private CollegeImportResponse analyze(MultipartFile file, boolean persist) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV file is empty");
        }
        if (file.getSize() > MAX_IMPORT_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "CSV file must be 5 MB or smaller");
        }
        String content;
        try {
            content = new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Could not read CSV file", exception);
        }
        List<CollegeRow> rows = parse(content);
        List<String> errors = new ArrayList<>();
        Set<String> names = new HashSet<>();
        Map<String, College> existing = new HashMap<>();
        collegeRepository.findAll().forEach(college ->
                existing.put(normalize(college.getName()), college));
        Map<String, String> finalSupervisorEmails = new HashMap<>();
        existing.forEach((key, college) -> {
            if (college.getSupervisorEmail() != null && !college.getSupervisorEmail().isBlank()) {
                finalSupervisorEmails.put(key, normalize(college.getSupervisorEmail()));
            }
        });
        Map<String, Integer> importedRows = new HashMap<>();

        for (CollegeRow row : rows) {
            if (row.name().isBlank()) {
                errors.add("Row " + row.line() + ": college name is required");
                continue;
            }
            String key = normalize(row.name());
            importedRows.put(key, row.line());
            if (!names.add(key)) {
                errors.add("Row " + row.line() + ": duplicate college '" + row.name() + "' in CSV");
            }
            if (row.wings() < 1 || row.floors() < 1 || row.rooms() < 1 || row.subwings() < 0) {
                errors.add("Row " + row.line() + ": wings, floors, and rooms must be positive; subwings cannot be negative");
            }
            if (row.wings() > 10_000 || row.floors() > 10_000
                    || row.rooms() > 10_000 || row.subwings() > 10_000) {
                errors.add("Row " + row.line() + ": each location count is limited to 10,000");
            }
            if (row.name().length() > 160) {
                errors.add("Row " + row.line() + ": college name is limited to 160 characters");
            }
            if (row.supervisorEmail() != null) {
                if (!isValidEmail(row.supervisorEmail())) {
                    errors.add("Row " + row.line() + ": supervisor email is invalid");
                } else {
                    finalSupervisorEmails.put(key, normalize(row.supervisorEmail()));
                }
            }
            if (locationCount(row) > MAX_LOCATIONS_PER_COLLEGE) {
                errors.add("Row " + row.line() + ": generated hierarchy exceeds 10,000 locations");
            }
            College previous = existing.get(key);
            if (previous != null && (row.wings() < previous.getWingCount()
                    || row.subwings() < previous.getSubwingCount()
                    || row.floors() < previous.getFloorCount()
                    || row.rooms() < previous.getRoomCount())) {
                errors.add("Row " + row.line()
                        + ": existing location counts cannot be reduced because locations may have complaint history");
            }
        }
        Set<String> supervisorEmails = new HashSet<>();
        finalSupervisorEmails.forEach((collegeName, email) -> {
            if (!supervisorEmails.add(email)) {
                Integer line = importedRows.get(collegeName);
                errors.add(line == null
                        ? "Existing supervisor email roster contains duplicate addresses"
                        : "Row " + line + ": supervisor email is assigned to multiple colleges");
            }
        });
        if (!errors.isEmpty()) {
            return new CollegeImportResponse(false, rows.size(), 0, List.copyOf(errors));
        }
        if (persist) {
            for (CollegeRow row : rows) {
                College college = existing.get(normalize(row.name()));
                if (college == null) {
                    college = new College(row.name(), row.wings(), row.subwings(), row.floors(), row.rooms());
                } else {
                    college.update(row.name(), row.wings(), row.subwings(), row.floors(), row.rooms());
                }
                if (row.supervisorEmail() != null) {
                    college.setSupervisorEmail(row.supervisorEmail());
                }
                college.markRegistered();
                college = collegeRepository.save(college);
                generateLocations(college);
            }
        }
        return new CollegeImportResponse(true, rows.size(), persist ? rows.size() : 0, List.of());
    }

    private void generateLocations(College college) {
        Map<String, HostelLocation> locations = new HashMap<>();
        locationRepository.findByCollegeId(college.getId())
                .forEach(location -> locations.put(location.getCode(), location));
        for (int wingIndex = 0; wingIndex < college.getWingCount(); wingIndex++) {
            String wingLetter = alphaCode(wingIndex);
            HostelLocation wing = upsert(locations, college, "W-" + wingLetter,
                    "Wing " + wingLetter, "Wing", null);
            if (college.getSubwingCount() > 0) {
                for (int subwing = 1; subwing <= college.getSubwingCount(); subwing++) {
                    String subwingCode = wingLetter + subwing;
                    HostelLocation subwingLocation = upsert(locations, college, "SW-" + subwingCode,
                            subwingCode, "Subwing", wing);
                    String legacyFloorPrefix = "W-" + wingLetter;
                    String floorPrefix = subwing == 1 && locations.containsKey(legacyFloorPrefix + "-F1")
                            ? legacyFloorPrefix : "SW-" + subwingCode;
                    generateFloors(locations, college, subwingLocation,
                            floorPrefix, college.getFloorCount(), college.getRoomCount());
                }
            } else {
                generateFloors(locations, college, wing, "W-" + wingLetter,
                        college.getFloorCount(), college.getRoomCount());
            }
        }
    }

    private void generateFloors(Map<String, HostelLocation> locations, College college,
            HostelLocation parent, String parentCode, int floorCount, int roomCount) {
        for (int floorNumber = 1; floorNumber <= floorCount; floorNumber++) {
            String floorCode = parentCode + "-F" + floorNumber;
            HostelLocation floor = upsert(locations, college, floorCode,
                    "Floor " + floorNumber, "Floor", parent);
            for (int roomNumber = 1; roomNumber <= roomCount; roomNumber++) {
                upsert(locations, college, floorCode + "-R" + roomNumber,
                        "Room " + roomNumber, "Room", floor);
            }
        }
    }

    private HostelLocation upsert(Map<String, HostelLocation> locations, College college,
            String code, String name, String level, HostelLocation parent) {
        HostelLocation location = locations.get(code);
        if (location == null) {
            location = new HostelLocation(college, code, name, level, parent);
        } else {
            location.update(name, level, parent);
        }
        location = locationRepository.save(location);
        locations.put(code, location);
        return location;
    }

    private long locationCount(CollegeRow row) {
        long perWing = row.subwings() == 0
                ? 1L + (long) row.floors() * (1L + row.rooms())
                : 1L + (long) row.subwings()
                        * (1L + (long) row.floors() * (1L + row.rooms()));
        return (long) row.wings() * perWing;
    }

    private List<CollegeRow> parse(String content) {
        List<List<String>> csvRows = parseCsvRows(content.startsWith("\uFEFF")
                ? content.substring(1) : content);
        if (csvRows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV file has no content");
        }
        List<String> headers = csvRows.getFirst().stream()
                .map(value -> value.trim().toLowerCase(Locale.ROOT)).toList();
        if (headers.size() < REQUIRED_HEADERS.size()
                || !headers.subList(0, REQUIRED_HEADERS.size()).equals(REQUIRED_HEADERS)
                || headers.size() > REQUIRED_HEADERS.size() + OPTIONAL_HEADERS.size()
                || !OPTIONAL_HEADERS.containsAll(headers.subList(REQUIRED_HEADERS.size(), headers.size()))
                || headers.subList(REQUIRED_HEADERS.size(), headers.size()).stream().distinct().count()
                        != headers.size() - REQUIRED_HEADERS.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "CSV must start with College Name, Number of Wings, Number of Floors, Number of Rooms; "
                            + "Number of Subwings and Supervisor Email are optional columns");
        }
        int subwingsIndex = headers.indexOf("number of subwings");
        int supervisorEmailIndex = headers.indexOf("supervisor email");
        List<CollegeRow> rows = new ArrayList<>();
        for (int i = 1; i < csvRows.size(); i++) {
            List<String> values = csvRows.get(i);
            if (values.size() == 1 && values.getFirst().isBlank()) {
                continue;
            }
            if (values.size() != headers.size()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Row " + (i + 1) + ": expected " + headers.size() + " columns, got " + values.size());
            }
            try {
                rows.add(new CollegeRow(i + 1, values.get(0).trim(),
                        Integer.parseInt(values.get(1).trim()),
                        Integer.parseInt(values.get(2).trim()),
                        Integer.parseInt(values.get(3).trim()),
                        subwingsIndex >= 0 && !values.get(subwingsIndex).isBlank()
                                ? Integer.parseInt(values.get(subwingsIndex).trim()) : 0,
                        supervisorEmailIndex >= 0 && !values.get(supervisorEmailIndex).isBlank()
                                ? values.get(supervisorEmailIndex).trim().toLowerCase(Locale.ROOT) : null));
            } catch (NumberFormatException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Row " + (i + 1) + ": wing, floor, room, and subwing counts must be whole numbers");
            }
        }
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "CSV contains no college rows");
        }
        return rows;
    }

    private List<List<String>> parseCsvRows(String csv) {
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder field = new StringBuilder();
        boolean quoted = false;
        boolean afterQuote = false;
        for (int i = 0; i < csv.length(); i++) {
            char current = csv.charAt(i);
            if (quoted) {
                if (current == '"' && i + 1 < csv.length() && csv.charAt(i + 1) == '"') {
                    field.append('"');
                    i++;
                } else if (current == '"') {
                    quoted = false;
                    afterQuote = true;
                } else {
                    field.append(current);
                }
                continue;
            }
            if (afterQuote && current != ',' && current != '\r' && current != '\n'
                    && !Character.isWhitespace(current)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Invalid CSV: unexpected character after a quoted field");
            }
            if (current == '"' && field.isEmpty() && !afterQuote) {
                quoted = true;
            } else if (current == ',') {
                row.add(field.toString().trim());
                field.setLength(0);
                afterQuote = false;
            } else if (current == '\r' || current == '\n') {
                if (current == '\r' && i + 1 < csv.length() && csv.charAt(i + 1) == '\n') {
                    i++;
                }
                row.add(field.toString().trim());
                field.setLength(0);
                if (!(row.size() == 1 && row.getFirst().isEmpty())) {
                    rows.add(row);
                }
                row = new ArrayList<>();
                afterQuote = false;
            } else if (!afterQuote) {
                field.append(current);
            }
        }
        if (quoted) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid CSV: unclosed quoted field");
        }
        if (field.length() > 0 || !row.isEmpty() || afterQuote) {
            row.add(field.toString().trim());
            rows.add(row);
        }
        return rows;
    }

    private String normalize(String value) {
        return value.trim().toLowerCase(Locale.ROOT);
    }

    private boolean isValidEmail(String email) {
        return email.length() <= 254
                && email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    }

    private String alphaCode(int index) {
        StringBuilder code = new StringBuilder();
        int value = index + 1;
        while (value > 0) {
            value--;
            code.insert(0, (char) ('A' + value % 26));
            value /= 26;
        }
        return code.toString();
    }

    private record CollegeRow(int line, String name, int wings, int floors, int rooms, int subwings,
            String supervisorEmail) {
    }
}
