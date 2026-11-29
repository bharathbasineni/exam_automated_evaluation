package com.evaluationengine.evaluationservice.config;

import com.evaluationengine.evaluationservice.client.AiServiceClient;
import com.evaluationengine.evaluationservice.client.ExamServiceClient;
import com.evaluationengine.evaluationservice.client.SubmissionServiceClient;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Primary;
import org.springframework.web.client.RestClient;

import java.lang.reflect.Method;

import static org.assertj.core.api.Assertions.assertThat;

class ClientConfigTest {

    private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
            .withUserConfiguration(
                    ClientConfig.class,
                    AiServiceClient.class,
                    ExamServiceClient.class,
                    SubmissionServiceClient.class
            );

    @Test
    @DisplayName("restClientBuilder should be @Primary and not have @LoadBalanced annotation")
    void verifyDirectRestClientBuilderAnnotations() throws NoSuchMethodException {
        Method directMethod = ClientConfig.class.getMethod("restClientBuilder");
        assertThat(directMethod.isAnnotationPresent(Primary.class))
                .as("Eureka/default RestClient.Builder should be @Primary")
                .isTrue();
        assertThat(directMethod.isAnnotationPresent(LoadBalanced.class))
                .as("Eureka/default RestClient.Builder must NOT be annotated with @LoadBalanced to avoid intercepting Eureka server requests")
                .isFalse();
    }

    @Test
    @DisplayName("loadBalancedRestClientBuilder should have @LoadBalanced and @Qualifier annotations")
    void verifyLoadBalancedRestClientBuilderAnnotations() throws NoSuchMethodException {
        Method lbMethod = ClientConfig.class.getMethod("loadBalancedRestClientBuilder");
        assertThat(lbMethod.isAnnotationPresent(LoadBalanced.class))
                .as("Internal microservice RestClient.Builder must be annotated with @LoadBalanced")
                .isTrue();
        assertThat(lbMethod.isAnnotationPresent(Qualifier.class))
                .as("Internal microservice RestClient.Builder should be qualified with loadBalancedRestClientBuilder")
                .isTrue();
        assertThat(lbMethod.getAnnotation(Qualifier.class).value())
                .isEqualTo("loadBalancedRestClientBuilder");
    }

    @Test
    @DisplayName("Context should resolve direct RestClient.Builder as default and load-balanced when qualified")
    void verifyContextResolution() {
        contextRunner.run(context -> {
            assertThat(context).hasBean("restClientBuilder");
            assertThat(context).hasBean("loadBalancedRestClientBuilder");

            RestClient.Builder defaultBuilder = context.getBean(RestClient.Builder.class);
            RestClient.Builder directBuilder = context.getBean("restClientBuilder", RestClient.Builder.class);
            RestClient.Builder lbBuilder = context.getBean("loadBalancedRestClientBuilder", RestClient.Builder.class);

            assertThat(defaultBuilder)
                    .as("Unqualified / default injection must resolve to the direct RestClient.Builder for Eureka client")
                    .isSameAs(directBuilder);

            assertThat(lbBuilder)
                    .as("Load-balanced builder is distinct from direct builder")
                    .isNotSameAs(directBuilder);

            assertThat(context).hasSingleBean(AiServiceClient.class);
            assertThat(context).hasSingleBean(ExamServiceClient.class);
            assertThat(context).hasSingleBean(SubmissionServiceClient.class);
        });
    }
}
