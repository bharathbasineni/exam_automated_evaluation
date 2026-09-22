package com.evaluationengine.submissionservice.service;

import com.evaluationengine.submissionservice.dto.AnswerRequest;
import com.evaluationengine.submissionservice.dto.SaveAnswersRequest;
import com.evaluationengine.submissionservice.dto.StartSubmissionRequest;
import com.evaluationengine.submissionservice.dto.SubmissionDetailResponse;
import com.evaluationengine.submissionservice.dto.SubmissionResponse;
import com.evaluationengine.submissionservice.exception.InvalidAnswerException;
import com.evaluationengine.submissionservice.exception.SubmissionNotFoundException;
import com.evaluationengine.submissionservice.exception.SubmissionOwnershipException;
import com.evaluationengine.submissionservice.exception.SubmissionStateException;
import com.evaluationengine.submissionservice.model.Answer;
import com.evaluationengine.submissionservice.model.Submission;
import com.evaluationengine.submissionservice.model.SubmissionStatus;
import com.evaluationengine.submissionservice.repository.AnswerRepository;
import com.evaluationengine.submissionservice.repository.SubmissionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class SubmissionService {

    private static final Pattern OPTION_PATTERN = Pattern.compile("^[A-D]$");

    private final SubmissionRepository submissionRepository;
    private final AnswerRepository answerRepository;

    public SubmissionService(SubmissionRepository submissionRepository, AnswerRepository answerRepository) {
        this.submissionRepository = submissionRepository;
        this.answerRepository = answerRepository;
    }

    @Transactional
    public SubmissionResponse startSubmission(StartSubmissionRequest request) {
        String studentId = request.getStudentId() != null ? request.getStudentId().trim() : "";
        Long examId = request.getExamId();

        Optional<Submission> existing = submissionRepository.findByExamIdAndStudentId(examId, studentId);
        if (existing.isPresent()) {
            Submission sub = existing.get();
            if (sub.getStatus() == SubmissionStatus.IN_PROGRESS) {
                throw new SubmissionStateException("A submission is already in progress for exam " + examId + " and student " + studentId);
            } else if (sub.getStatus() == SubmissionStatus.SUBMITTED) {
                throw new SubmissionStateException("A submission has already been submitted for exam " + examId + " and student " + studentId);
            } else if (sub.getStatus() == SubmissionStatus.EVALUATED) {
                throw new SubmissionStateException("A submission has already been evaluated for exam " + examId + " and student " + studentId);
            }
        }

        Submission submission = new Submission(examId, studentId, LocalDateTime.now());
        submission.setStatus(SubmissionStatus.IN_PROGRESS);

        Submission saved = submissionRepository.save(submission);
        return SubmissionResponse.fromSubmission(saved);
    }

    @Transactional(readOnly = true)
    public SubmissionResponse getSubmission(Long submissionId) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new SubmissionNotFoundException("Submission not found with id: " + submissionId));
        return SubmissionResponse.fromSubmission(submission);
    }

    @Transactional(readOnly = true)
    public SubmissionDetailResponse getSubmissionDetails(Long submissionId) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new SubmissionNotFoundException("Submission not found with id: " + submissionId));
        List<Answer> answers = answerRepository.findBySubmissionId(submissionId);
        return SubmissionDetailResponse.from(submission, answers);
    }

    @Transactional(readOnly = true)
    public List<SubmissionResponse> getStudentSubmissions(String studentId) {
        String trimmed = studentId != null ? studentId.trim() : "";
        return submissionRepository.findByStudentId(trimmed).stream()
                .map(SubmissionResponse::fromSubmission)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<SubmissionResponse> getExamSubmissions(Long examId) {
        return submissionRepository.findByExamId(examId).stream()
                .map(SubmissionResponse::fromSubmission)
                .collect(Collectors.toList());
    }

    @Transactional
    public SubmissionDetailResponse saveAnswers(Long submissionId, SaveAnswersRequest request) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new SubmissionNotFoundException("Submission not found with id: " + submissionId));

        String studentId = request.getStudentId() != null ? request.getStudentId().trim() : "";
        if (!submission.getStudentId().equals(studentId)) {
            throw new SubmissionOwnershipException("Student " + studentId + " does not own submission " + submissionId);
        }

        if (submission.getStatus() != SubmissionStatus.IN_PROGRESS) {
            throw new SubmissionStateException("Cannot save answers. Submission status is " + submission.getStatus() + ". Only IN_PROGRESS submissions can be updated.");
        }

        if (request.getAnswers() != null) {
            for (AnswerRequest answerReq : request.getAnswers()) {
                if (answerReq.getQuestionId() == null) {
                    throw new InvalidAnswerException("Question ID is required for each answer");
                }

                String selectedOption = answerReq.getSelectedOption();
                if (selectedOption != null) {
                    if (!OPTION_PATTERN.matcher(selectedOption).matches()) {
                        throw new InvalidAnswerException("Selected option must be A, B, C, or D. Found: " + selectedOption);
                    }
                }

                Optional<Answer> existingAnswer = answerRepository.findBySubmissionIdAndQuestionId(submissionId, answerReq.getQuestionId());
                if (existingAnswer.isPresent()) {
                    Answer answer = existingAnswer.get();
                    answer.setSelectedOption(selectedOption);
                    answer.setAnsweredAt(LocalDateTime.now());
                    answerRepository.save(answer);
                } else {
                    Answer answer = new Answer(submission, answerReq.getQuestionId(), selectedOption, LocalDateTime.now());
                    submission.addAnswer(answer);
                    answerRepository.save(answer);
                }
            }
        }

        List<Answer> updatedAnswers = answerRepository.findBySubmissionId(submissionId);
        return SubmissionDetailResponse.from(submission, updatedAnswers);
    }

    @Transactional
    public SubmissionDetailResponse submitSubmission(Long submissionId, String studentId) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new SubmissionNotFoundException("Submission not found with id: " + submissionId));

        String trimmedStudentId = studentId != null ? studentId.trim() : "";
        if (!submission.getStudentId().equals(trimmedStudentId)) {
            throw new SubmissionOwnershipException("Student " + trimmedStudentId + " does not own submission " + submissionId);
        }

        if (submission.getStatus() != SubmissionStatus.IN_PROGRESS) {
            throw new SubmissionStateException("Submission cannot be submitted. Current status is " + submission.getStatus());
        }

        submission.setStatus(SubmissionStatus.SUBMITTED);
        submission.setSubmittedAt(LocalDateTime.now());
        Submission saved = submissionRepository.save(submission);

        List<Answer> answers = answerRepository.findBySubmissionId(submissionId);
        return SubmissionDetailResponse.from(saved, answers);
    }
}
