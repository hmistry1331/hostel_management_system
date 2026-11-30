package com.example.hostel_managment.demo.job.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {
    private static final Logger logger = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String fromEmail;

    @Autowired
    public EmailService(@Autowired(required = false) JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public boolean sendOtpEmail(String toEmail, String studentName, Long jobId, String otp) {
        if (mailSender == null || fromEmail == null || fromEmail.isBlank()) {
            logger.warn("Mail is not fully configured (MAIL_USERNAME is empty in .env). Email will not be sent. OTP: {}", otp);
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail.trim());
            message.setTo(toEmail.trim());
            message.setSubject("Hostel Maintenance Request #" + jobId + " - Completion OTP");
            message.setText("Hello " + (studentName != null ? studentName : "Student") + ",\n\n"
                    + "The maintenance worker has arrived and completed your repair request #" + jobId + ".\n\n"
                    + "Your 6-digit verification OTP code is:\n"
                    + "👉  " + otp + "  👈\n\n"
                    + "Please share this code with the worker only after verifying the maintenance work.\n"
                    + "This OTP is valid for 15 minutes.\n\n"
                    + "Regards,\n"
                    + "Hostel Maintenance & Services");

            mailSender.send(message);
            logger.info("Successfully sent completion OTP email to {} for Job #{}", toEmail, jobId);
            return true;
        } catch (Exception ex) {
            logger.error("Failed to send OTP email to {}: {}", toEmail, ex.getMessage(), ex);
            return false;
        }
    }
}
