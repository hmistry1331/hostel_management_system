package com.example.hostel_managment.demo.auth.service;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.List;
import java.util.Map;

@Service
public class SupervisorVerificationEmailService {
    private final RestClient restClient;
    private final String apiKey;
    private final String apiUrl;
    private final String senderEmail;
    private final String senderName;
    private final String frontendUrl;

    public SupervisorVerificationEmailService(RestClient.Builder restClientBuilder,
            @Value("${app.email.brevo.api-key:}") String apiKey,
            @Value("${app.email.brevo.api-url:https://api.brevo.com/v3/smtp/email}") String apiUrl,
            @Value("${app.email.brevo.sender-email:}") String senderEmail,
            @Value("${app.email.brevo.sender-name:ServiceConnect}") String senderName,
            @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.restClient = restClientBuilder.build();
        this.apiKey = apiKey.trim();
        this.apiUrl = apiUrl;
        this.senderEmail = senderEmail.trim();
        this.senderName = senderName.trim();
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    public void sendVerificationLink(AppUser supervisor, String token) {
        if (apiKey.isBlank() || senderEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Supervisor email confirmation is not configured. Please contact the system administrator.");
        }
        String confirmationLink = frontendUrl + "/verify-email#token=" + token;
        String text = "Hello " + supervisor.getName() + ",\n\n"
                + "Confirm your supervisor account for " + supervisor.getCollege().getName()
                + " by opening this link:\n\n" + confirmationLink
                + "\n\nThis link expires in 24 hours. If you did not request this account, you can ignore this email.";
        Map<String, Object> request = Map.of(
                "sender", Map.of("name", senderName, "email", senderEmail),
                "to", List.of(Map.of("email", supervisor.getEmail(), "name", supervisor.getName())),
                "subject", "Confirm your ServiceConnect supervisor account",
                "textContent", text);
        try {
            restClient.post()
                    .uri(apiUrl)
                    .header("api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Confirmation email could not be sent. Please try signing up again.", exception);
        }
    }
}
