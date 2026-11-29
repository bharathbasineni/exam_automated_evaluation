package com.evaluationengine.evaluationservice.config;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.web.client.RestClient;

@Configuration
public class ClientConfig {

    /**
     * Direct RestClient.Builder without @LoadBalanced for non-service-discovery HTTP calls,
     * notably the Eureka client registration and heartbeat calls to http://localhost:8761/eureka/.
     */
    @Bean
    @Primary
    public RestClient.Builder restClientBuilder() {
        return RestClient.builder();
    }

    /**
     * Load-balanced RestClient.Builder for internal microservice calls
     * (e.g. AI-SERVICE, EXAM-SERVICE, SUBMISSION-SERVICE).
     */
    @Bean
    @LoadBalanced
    @Qualifier("loadBalancedRestClientBuilder")
    public RestClient.Builder loadBalancedRestClientBuilder() {
        return RestClient.builder();
    }
}
