package com.evaluationengine.authservice.exception;

public class DuplicateStudentIdException extends RuntimeException {

    public DuplicateStudentIdException(String message) {
        super(message);
    }
}
