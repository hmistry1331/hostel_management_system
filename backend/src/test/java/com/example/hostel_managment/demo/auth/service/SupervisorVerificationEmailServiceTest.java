package com.example.hostel_managment.demo.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;

import com.example.hostel_managment.demo.auth.domain.AppUser;
import com.example.hostel_managment.demo.auth.domain.UserRole;
import com.example.hostel_managment.demo.college.domain.College;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

class SupervisorVerificationEmailServiceTest {
    private static final String BREVO_URL = "https://api.brevo.com/v3/smtp/email";

    @Test
    void postsConfirmationMessageToBrevoWithApiKeyAndEmailContent() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        SupervisorVerificationEmailService service = service(builder, "test-api-key");
        server.expect(requestTo(BREVO_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("api-key", "test-api-key"))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.sender.email", is("noreply@example.test")))
                .andExpect(jsonPath("$.to[0].email", is("supervisor@example.test")))
                .andExpect(jsonPath("$.subject", is("Confirm your ServiceConnect supervisor account")))
                .andExpect(jsonPath("$.textContent",
                        containsString("https://app.example.test/verify-email#token=secure-token")))
                .andRespond(withStatus(HttpStatus.CREATED));

        service.sendVerificationLink(supervisor(), "secure-token");

        server.verify();
    }

    @Test
    void reportsBrevoFailureToTheSignupFlow() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        SupervisorVerificationEmailService service = service(builder, "test-api-key");
        server.expect(requestTo(BREVO_URL))
                .andRespond(withStatus(HttpStatus.BAD_GATEWAY));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.sendVerificationLink(supervisor(), "secure-token"));

        assertEquals(503, exception.getStatusCode().value());
        server.verify();
    }

    @Test
    void rejectsEmailSendingWhenBrevoCredentialsAreMissing() {
        SupervisorVerificationEmailService service = service(RestClient.builder(), "");

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.sendVerificationLink(supervisor(), "secure-token"));

        assertEquals(503, exception.getStatusCode().value());
    }

    private SupervisorVerificationEmailService service(RestClient.Builder builder, String apiKey) {
        return new SupervisorVerificationEmailService(builder, apiKey, BREVO_URL,
                "noreply@example.test", "ServiceConnect", "https://app.example.test/");
    }

    private AppUser supervisor() {
        College college = new College("Test College", 1, 0, 1, 1);
        return new AppUser("Supervisor", "supervisor@example.test",
                "password-hash", UserRole.ADMIN, college);
    }
}
