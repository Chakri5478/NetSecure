package com.netsecure.service;

import com.netsecure.dto.ScanResponse;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Service
public class NmapService {

    private static final String NMAP_PATH = "/usr/bin/nmap";
    private static final long TIMEOUT_SECONDS = 180;

    public ScanResponse scan(String target, String scanType, String ports) {

        // Validate target
        if (target == null || target.isBlank()) {
            throw new IllegalArgumentException(
                    "Target cannot be empty."
            );
        }

        String validatedTarget = target.trim();

        try {
            InetAddress address =
                    InetAddress.getByName(validatedTarget);

            if (!address.isLoopbackAddress()) {
                throw new IllegalArgumentException(
                        "Only the local test system is currently permitted."
                );
            }

        } catch (IOException e) {
            throw new IllegalArgumentException(
                    "Invalid scan target."
            );
        }

        List<String> command = buildCommand(scanType, ports);
        command.add(validatedTarget);

        long startTime = System.currentTimeMillis();
        Path outputFile = null;
        Process process = null;

        try {
            outputFile = Files.createTempFile(
                    "netsecure-nmap-", ".txt"
            );

            ProcessBuilder builder = new ProcessBuilder(command);

            builder.redirectErrorStream(true);
            builder.redirectOutput(outputFile.toFile());

            process = builder.start();

            boolean completed = process.waitFor(
                    TIMEOUT_SECONDS,
                    TimeUnit.SECONDS
            );

            if (!completed) {
                process.destroyForcibly();
                process.waitFor();

                throw new RuntimeException(
                        "Nmap scan timed out."
                );
            }

            String output = Files.readString(
                    outputFile,
                    StandardCharsets.UTF_8
            );

            long duration =
                    System.currentTimeMillis() - startTime;

            if (process.exitValue() != 0) {
                throw new RuntimeException(
                        "Nmap execution failed."
                );
            }

            return new ScanResponse(
                    validatedTarget,
                    "COMPLETED",
                    output,
                    duration
            );

        } catch (IOException e) {
            throw new RuntimeException(
                    "Unable to execute Nmap.",
                    e
            );

        } catch (InterruptedException e) {
            if (process != null && process.isAlive()) {
                process.destroyForcibly();
            }

            Thread.currentThread().interrupt();

            throw new RuntimeException(
                    "Nmap execution interrupted.",
                    e
            );

        } finally {
            if (outputFile != null) {
                try {
                    Files.deleteIfExists(outputFile);
                } catch (IOException ignored) {
                    // Temporary file cleanup failure
                }
            }
        }
    }

    // Only these fixed options can reach Nmap
    private List<String> buildCommand(String scanType, String ports) {
        String type = scanType == null ? "default" : scanType;

        List<String> options = switch (type) {
            case "default" -> List.of("-sT", "--top-ports", "20");
            case "quick" -> List.of("-sT", "-F");
            case "service" -> List.of("-sT", "-sV", "--top-ports", "100");
            case "ports" -> List.of("-sT", "-p", validatePorts(ports));
            case "allports" -> List.of("-sT", "-p-");
            case "ping" -> List.of("-sn");
            case "scripts" -> List.of("-sT", "-sC", "--top-ports", "100");
            default -> throw new IllegalArgumentException(
                    "Unknown scan type."
            );
        };

        List<String> command = new ArrayList<>();
        command.add(NMAP_PATH);
        command.addAll(options);
        command.add("-oN");
        command.add("-");
        return command;
    }

    // Accepts values such as 22,80,8000-8100
    private String validatePorts(String ports) {
        String value = ports == null ? "" : ports.replace(" ", "");

        if (value.length() > 100 || !value.matches(
                "[0-9]{1,5}(-[0-9]{1,5})?(,[0-9]{1,5}(-[0-9]{1,5})?)*")) {
            throw new IllegalArgumentException(
                    "Enter ports like 22,80,443 or 1-1000."
            );
        }

        for (String part : value.split(",")) {
            String[] range = part.split("-");
            int first = Integer.parseInt(range[0]);
            int last = Integer.parseInt(range[range.length - 1]);

            if (first < 1 || last > 65535 || first > last) {
                throw new IllegalArgumentException(
                        "Ports must be between 1 and 65535."
                );
            }
        }

        return value;
    }
}
