package com.example.hostel_managment.demo.job.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Service
public class JobAssignmentNotificationService {

    private static final Logger logger = LoggerFactory.getLogger(JobAssignmentNotificationService.class);

    private final RestClient restClient;
    private final boolean enabled;
    private final String webhookUrl;
    private final String webhookSecret;

    public JobAssignmentNotificationService(
            @Value("${automation.job-assigned-webhook.enabled:false}") boolean enabled,
            @Value("${automation.job-assigned-webhook.url:}") String webhookUrl,
            @Value("${automation.job-assigned-webhook.secret:}") String webhookSecret) {
        this.restClient = RestClient.builder().build();
        this.enabled = enabled;
        this.webhookUrl = webhookUrl;
        this.webhookSecret = webhookSecret;
    }

    @Async("notificationTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void sendAssignmentNotification(JobAssignedEvent event) {
        if (!enabled) {
            return;
        }

        if (webhookUrl == null || webhookUrl.isBlank()) {
            logger.warn("Job assignment webhook is enabled but no webhook URL is configured");
            return;
        }
        if (event.workerEmail() == null || event.workerEmail().isBlank()) {
            logger.warn("Cannot notify worker for jobId={} because the worker has no email account",
                    event.jobId());
            return;
        }

        try {
            restClient.post()
                    .uri(webhookUrl)
                    .contentType(MediaType.APPLICATION_JSON)
                    .headers(headers -> {
                        if (webhookSecret != null && !webhookSecret.isBlank()) {
                            headers.set("X-Hostel-Webhook-Secret", webhookSecret);
                        }
                    })
                    .body(Map.ofEntries(
                            Map.entry("event", event.event()),
                            Map.entry("jobId", event.jobId()),
                            Map.entry("workerName", event.workerName()),
                            Map.entry("workerEmail", event.workerEmail()),
                            Map.entry("studentName", event.studentName() == null ? "" : event.studentName()),
                            Map.entry("problemDescription", event.problemDescription()),
                            Map.entry("category", event.category()),
                            Map.entry("urgency", event.urgency()),
                            Map.entry("locationPath", event.locationPath()),
                            Map.entry("wing", event.wing() == null ? "" : event.wing()),
                            Map.entry("subwing", event.subwing() == null ? "" : event.subwing()),
                            Map.entry("block", event.block() == null ? "" : event.block()),
                            Map.entry("floor", event.floor() == null ? "" : event.floor()),
                            Map.entry("room", event.room() == null ? "" : event.room()),
                            Map.entry("contactNumber",
                                    event.contactNumber() == null ? "" : event.contactNumber())))
                    .retrieve()
                    .toBodilessEntity();
        } catch (Exception exception) {
            logger.error("Job assignment webhook delivery failed for jobId={}", event.jobId(), exception);
        }
    }
}
