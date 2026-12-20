package com.netsecure.dto;

public record ScanResponse(
        String target,
        String status,
        String output,
        long durationMs
) {
}
