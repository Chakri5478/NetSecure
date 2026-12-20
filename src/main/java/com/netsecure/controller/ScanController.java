package com.netsecure.controller;

import com.netsecure.dto.ScanResponse;
import com.netsecure.service.NmapService;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.concurrent.Semaphore;

@RestController
@CrossOrigin(
    origins = {
        "http://localhost:8080",
        "https://netsecure-chakri.duckdns.org"
    },
    allowCredentials = "true"
)
@RequestMapping("/api/scans")
public class ScanController {

    // At most two scans run at the same time on the server
    private final Semaphore slots = new Semaphore(2);

    private final NmapService nmapService;

    public ScanController(NmapService nmapService) {
        this.nmapService = nmapService;
    }

    public record ScanRequest(String target, String scanType, String ports) {}

    @PostMapping
    public ResponseEntity<?> startScan(
            @RequestBody ScanRequest request,
            HttpServletRequest httpRequest) {

        // Only signed-in users can scan
        if (AuthSession.currentUserId(httpRequest) == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body("Please sign in to run scans.");
        }

        if (!slots.tryAcquire()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body("The server is busy. Please try again in a moment.");
        }

        try {
            if (request == null || request.target() == null) {
                return ResponseEntity.badRequest()
                        .body("Target is required.");
            }

            ScanResponse response = nmapService.scan(
                    request.target(),
                    request.scanType(),
                    request.ports()
            );

            return ResponseEntity.ok(response);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(e.getMessage());

        } catch (RuntimeException e) {
            return ResponseEntity.status(
                    HttpStatus.INTERNAL_SERVER_ERROR
            ).body("Scan execution failed.");

        } finally {
            slots.release();
        }
    }
}
