package com.evaluationengine.evaluationservice;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class EvaluationServiceApplicationTests {

    @Autowired
    private DataSource dataSource;

    @Test
    @DisplayName("Context loads and DataSource connects to PostgreSQL evaluation_engine_evaluation")
    void contextLoads() throws SQLException {
        assertThat(dataSource).isNotNull();
        try (Connection connection = dataSource.getConnection()) {
            assertThat(connection).isNotNull();
            assertThat(connection.getCatalog()).startsWith("evaluation_engine_evaluation");
            assertThat(connection.isValid(2)).isTrue();
        }
    }

}
