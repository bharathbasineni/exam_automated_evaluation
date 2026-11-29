package com.evaluationengine.aiservice;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class AiServiceApplication {

    private static final Logger log = LoggerFactory.getLogger(AiServiceApplication.class);

    public static void main(String[] args) {
        SpringApplication.run(AiServiceApplication.class, args);
        log.info("ai-service started successfully on port 8085.");
    }
}
