import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import { submissionService } from '../../services/submissionService';
import { QuestionCard } from '../../components/exam/QuestionCard';
import { QuestionNavigator } from '../../components/exam/QuestionNavigator';
import { Timer } from '../../components/exam/Timer';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { StudentBookletUpload } from '../../components/descriptive/StudentBookletUpload';
import {
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Clock,
  RotateCcw,
  ArrowRight,
  ShieldCheck,
  User
} from 'lucide-react';

export const ExamPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [descriptiveQuestions, setDescriptiveQuestions] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSubmissionId, setActiveSubmissionId] = useState(null);
  // HYBRID: tracks whether the MCQ portion was submitted; booklet upload follows
  const [hybridMcqSubmitted, setHybridMcqSubmitted] = useState(false);

  // Exam session state (100% local frontend state)
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // { [questionId]: optionId }
  const [markedForReview, setMarkedForReview] = useState([]); // [questionId, ...]
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isAutoSubmitted, setIsAutoSubmitted] = useState(false);
  const [submissionSummary, setSubmissionSummary] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);

  // Elapsed time tracker
  const startTimeRef = useRef(Date.now());

  const candidateId = user?.identifier || user?.rollNumber || 'Not provided';

  // Load exam, question, and assignment data
  useEffect(() => {
    const loadExamData = async () => {
      try {
        if (!user?.id) {
          setExam(null);
          setQuestions([]);
          setAssignment(null);
          setLoading(false);
          return;
        }
        const studentId = user.id;
        const examData = await examService.getExamById(id);
        const isDescriptive = examData?.examType === 'DESCRIPTIVE';
        const isHybrid = examData?.examType === 'HYBRID';
        const [questionsData, asgnData] = await Promise.all([
          isDescriptive
            ? examService.getDescriptiveQuestions(id, true)
            : isHybrid
              ? examService.getExamQuestions(id) // MCQ section for hybrid
              : examService.getExamQuestions(id),
          assignmentService.getAssignmentByExamAndStudent(id, studentId)
        ]);
        // For HYBRID, also load the descriptive questions (question-paper view only)
        let descriptiveQuestionsData = [];
        if (isHybrid) {
          try {
            descriptiveQuestionsData = await examService.getDescriptiveQuestions(id, true);
          } catch {
            descriptiveQuestionsData = [];
          }
        }
        setExam(examData);
        setQuestions(questionsData);
        setDescriptiveQuestions(descriptiveQuestionsData);
        setAssignment(asgnData);
        if (asgnData?.submissionId) {
          setActiveSubmissionId(asgnData.submissionId);
        }
      } catch (err) {
        console.error('Error loading examination session', err);
      } finally {
        setLoading(false);
      }
    };
    loadExamData();
  }, [id, user]);

  // Prevent accidental navigation while exam is active
  useEffect(() => {
    if (isSubmitted || loading) return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isSubmitted, loading]);

  // Option selection handler
  const handleSelectOption = (optionId) => {
    if (isSubmitted) return;
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: optionId
    }));
  };

  // Clear option handler
  const handleClearOption = () => {
    if (isSubmitted) return;
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    setAnswers((prev) => {
      const copy = { ...prev };
      delete copy[currentQ.id];
      return copy;
    });
  };

  // Toggle mark for review
  const handleToggleReview = () => {
    if (isSubmitted) return;
    const currentQ = questions[currentIndex];
    if (!currentQ) return;
    setMarkedForReview((prev) =>
      prev.includes(currentQ.id)
        ? prev.filter((qId) => qId !== currentQ.id)
        : [...prev, currentQ.id]
    );
  };

  // Navigation handlers
  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // Final submission handler - strictly requires backend confirmation from API Gateway
  const handleSubmitExam = async (isAuto = false) => {
    if (isSubmitted || isSubmitting) return;

    setIsSubmitting(true);
    setSubmissionError(null);

    const timeSpentSeconds = Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000));
    const answeredCount = Object.keys(answers).filter(
      (k) => answers[k] !== undefined && answers[k] !== null && answers[k] !== ''
    ).length;
    const unansweredCount = Math.max(0, questions.length - answeredCount);

    const summary = {
      answeredCount,
      unansweredCount,
      reviewCount: markedForReview.length,
      timeSpentSeconds
    };
    setSubmissionSummary(summary);

    try {
      const studentId = String(user?.studentId || user?.identifier || user?.id || 'STD-1');

      // 1. Initialize submission session with Submission Service via Gateway
      const startRes = await submissionService.startSubmission(id, studentId);
      const submissionId = startRes?.id;
      if (!submissionId) {
        throw new Error('Failed to initialize submission session with server.');
      }
      setActiveSubmissionId(submissionId);

      // 2. Save answers
      await submissionService.saveAnswers(submissionId, studentId, answers);

      // 3. Submit exam - must succeed to confirm completion
      const submitRes = await submissionService.submitExam(submissionId, studentId);
      if (!submitRes) {
        throw new Error('Server did not confirm examination submission.');
      }

      // ONLY show submitted confirmation when backend confirms success
      if (exam?.examType === 'HYBRID') {
        // For HYBRID: MCQ section done, now show booklet upload
        setHybridMcqSubmitted(true);
      } else {
        setIsSubmitted(true);
      }
      setIsAutoSubmitted(isAuto);
      setSubmissionError(null);
      setShowSubmitModal(false);
    } catch (err) {
      console.error('[ExamPage] Remote submission error:', err);
      const errorMsg =
        err.serverMessage ||
        err.response?.data?.message ||
        err.message ||
        'Submission could not be confirmed. Please check your connection and try again.';
      setSubmissionError(errorMsg);
      // Ensure submitted state is NOT shown
      setIsSubmitted(false);
      setIsAutoSubmitted(isAuto);
      setShowSubmitModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Timer auto-expire callback
  const handleAutoExpire = () => {
    if (!isSubmitted) {
      handleSubmitExam(true);
    }
  };

  const candidateStudentId = String(user?.studentId || user?.identifier || user?.id || 'STD-1');

  const handleBookletUpload = async (file) => {
    return await submissionService.uploadAnswerSheet(id, candidateStudentId, file, activeSubmissionId);
  };

  // Loading state
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)' }}>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            Initializing Secure Exam Session...
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Loading questions and timing controls
          </p>
        </div>
      </div>
    );
  }

  // If assignment is already COMPLETED, do not allow re-attempt
  if (assignment?.status === 'COMPLETED' && !isSubmitted) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '2rem' }}>
        <Card style={{ maxWidth: '480px', textAlign: 'center', padding: '2.5rem' }}>
          <CheckCircle2 size={36} style={{ color: 'var(--success)', margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            Examination Already Completed
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            You have already submitted your response sheet for <strong>{exam?.title}</strong>. Re-attempts are not permitted.
          </p>
          <Button variant="primary" onClick={() => navigate('/student')}>
            Return to Student Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  // If exam is not assigned to current student, do not allow attempt
  if (!assignment && !isSubmitted) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '2rem' }}>
        <Card style={{ maxWidth: '480px', textAlign: 'center', padding: '2.5rem' }}>
          <AlertTriangle size={36} style={{ color: 'var(--warning)', margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            Examination Not Assigned
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            You are not assigned to take <strong>{exam?.title || 'this examination'}</strong>. Access to unassigned examinations is restricted.
          </p>
          <Button variant="primary" onClick={() => navigate('/student/exams')}>
            Return to Available Exams
          </Button>
        </Card>
      </div>
    );
  }

  // Not found / unpublished guard
  if (!exam || questions.length === 0) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '2rem' }}>
        <Card style={{ maxWidth: '460px', textAlign: 'center', padding: '2.5rem' }}>
          <AlertTriangle size={36} style={{ color: 'var(--danger)', margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            Examination Session Unavailable
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
            This examination cannot be accessed. It may be unpublished or does not contain registered questions.
          </p>
          <Button variant="primary" onClick={() => navigate('/student/exams')}>
            Return to Available Exams
          </Button>
        </Card>
      </div>
    );
  }

  // If exam is in DRAFT status, do not allow attempt
  if (exam.status === 'DRAFT') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '2rem' }}>
        <Card style={{ maxWidth: '480px', textAlign: 'center', padding: '2.5rem' }}>
          <Badge variant="secondary" style={{ marginBottom: '1rem' }}>Draft / Unpublished</Badge>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            {exam.title}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
            This examination is currently in <em>Draft</em> status and is not yet published for student testing.
          </p>
          <Button variant="primary" onClick={() => navigate('/student/exams')}>
            Return to Available Exams
          </Button>
        </Card>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const answeredCount = Object.keys(answers).filter(
    (k) => answers[k] !== undefined && answers[k] !== null && answers[k] !== ''
  ).length;
  const unansweredCount = Math.max(0, questions.length - answeredCount);
  const reviewCount = markedForReview.length;
  const progressPercent = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--background)', display: 'flex', flexDirection: 'column' }}>
      {/* 1. Exam Header */}
      <header
        style={{
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 90,
          boxShadow: 'var(--shadow-xs)'
        }}
      >
        <div className="container">
          <div className="exam-header-content">
            {/* Left: Brand, Exam Title, & Candidate ID */}
            <div className="exam-header-left">
              <Link to="/" className="brand-wordmark">
                <div className="brand-icon">E</div>
                <span>Exam Evaluation Engine</span>
              </Link>

              <div style={{ height: '24px', width: '1px', backgroundColor: 'var(--border)' }} />

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {exam.title}
                  </span>
                  {exam.code && (
                    <Badge variant="primary" style={{ fontSize: '0.675rem', padding: '0.1rem 0.4rem' }}>
                      {exam.code}
                    </Badge>
                  )}
                </div>
                <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                  Candidate ID: <strong>{candidateId}</strong>
                </div>
              </div>

              {!isSubmitted && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '0.5rem' }}>
                  <Badge variant="secondary" style={{ fontWeight: 600, fontSize: '0.75rem' }}>
                    Question {currentIndex + 1} of {questions.length}
                  </Badge>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    ({answeredCount} answered)
                  </span>
                </div>
              )}
            </div>

            {/* Right: Timer & Header Submit Button */}
            <div className="exam-header-right">
              {!isSubmitted && (
                <>
                  <Timer
                    initialMinutes={exam.durationMinutes || 30}
                    onTimeExpire={handleAutoExpire}
                    isPaused={isSubmitted}
                  />

                  <Button
                    variant="danger"
                    size="sm"
                    icon={Send}
                    onClick={() => setShowSubmitModal(true)}
                  >
                    Submit Exam
                  </Button>
                </>
              )}

              {isSubmitted && (
                <Badge variant="success">Exam Submitted</Badge>
              )}
            </div>
          </div>
        </div>

        {/* Progress Bar under header */}
        {!isSubmitted && (
          <div style={{ width: '100%', height: '3px', backgroundColor: 'var(--border)' }}>
            <div
              style={{
                height: '100%',
                width: `${progressPercent}%`,
                backgroundColor: 'var(--primary)',
                transition: 'width 0.25s ease'
              }}
            />
          </div>
        )}
      </header>

      {/* 2. Main Exam Interface Body */}
      <main style={{ flex: 1, padding: '1.75rem 1.25rem 3rem' }}>
        <div className="container" style={{ maxWidth: '1200px' }}>
          {/* Active Exam Mode */}
          {!isSubmitted ? (
            exam?.examType === 'HYBRID' && hybridMcqSubmitted ? (
              /* HYBRID: MCQ done → show descriptive question paper + booklet upload */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                <Card style={{ padding: '1.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <Badge variant="success">MCQ Section Submitted</Badge>
                    <Badge variant="primary">Descriptive Section</Badge>
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.25rem' }}>{exam.title}</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.25rem' }}>
                    Your MCQ answers have been recorded. Now write your answers for the descriptive questions on paper, scan them, and upload below.
                  </p>
                  {descriptiveQuestions.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      {descriptiveQuestions.map((q, idx) => (
                        <div
                          key={q.id || idx}
                          style={{
                            padding: '1.25rem',
                            backgroundColor: '#f8fafc',
                            border: '1px solid var(--border-color, #e2e8f0)',
                            borderRadius: '8px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.5rem' }}>
                            <div style={{ fontWeight: 700, fontSize: '1rem' }}>Question {q.questionNumber || idx + 1}</div>
                            <Badge variant="outline">{q.maxMarks} Marks</Badge>
                          </div>
                          <div style={{ fontSize: '0.925rem', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                            {q.questionText}
                          </div>
                          {q.rubricCriteria && q.rubricCriteria.length > 0 && (
                            <div style={{ paddingTop: '0.5rem', borderTop: '1px dashed #cbd5e1', marginTop: '0.75rem' }}>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                                EVALUATION CRITERIA:
                              </div>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                {q.rubricCriteria.map((r, rIdx) => (
                                  <span key={r.id || rIdx} style={{ fontSize: '0.75rem', backgroundColor: '#e2e8f0', color: '#334155', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                                    {r.criterionName} ({r.allocatedPoints} pts)
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No descriptive questions are configured for this exam.</p>
                  )}
                </Card>
                <Card style={{ padding: '1.75rem' }}>
                  <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.2rem', fontWeight: 700 }}>Upload Scanned Answer Booklet</h3>
                  <StudentBookletUpload
                    examId={exam.id}
                    studentId={candidateStudentId}
                    submissionId={activeSubmissionId}
                    handleBookletUpload={handleBookletUpload}
                    disabled={isSubmitted}
                    onSubmissionComplete={(doc) => {
                      setSubmissionSummary({
                        answeredCount: questions.length,
                        unansweredCount: 0,
                        timeSpentSeconds: Math.floor((Date.now() - startTimeRef.current) / 1000)
                      });
                      setIsSubmitted(true);
                    }}
                  />
                </Card>
              </div>
            ) : exam?.examType === 'DESCRIPTIVE' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                {/* Question Paper Section */}
                <Card style={{ padding: '1.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '1rem',
                      marginBottom: '1.5rem',
                      paddingBottom: '1rem',
                      borderBottom: '1px solid var(--border-color, #e2e8f0)'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <Badge variant="primary">Descriptive Examination</Badge>
                        <Badge variant="outline">{exam.subject || 'Core Subject'}</Badge>
                      </div>
                      <h2 style={{ fontSize: '1.35rem', fontWeight: 700, margin: '0.25rem 0' }}>
                        {exam.title}
                      </h2>
                      <p style={{ margin: 0, color: 'var(--text-muted, #64748b)', fontSize: '0.875rem' }}>
                        Write your handwritten solutions clearly on answer sheets, scan them, and upload your booklet below.
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary, #2563eb)' }}>
                        {exam.totalMarks || 100} Marks
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>
                        {questions.length} Questions Total
                      </div>
                    </div>
                  </div>

                  {/* List of Descriptive Questions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {questions.map((q, idx) => (
                      <div
                        key={q.id || idx}
                        style={{
                          padding: '1.25rem',
                          backgroundColor: '#f8fafc',
                          border: '1px solid var(--border-color, #e2e8f0)',
                          borderRadius: '8px'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '1rem',
                            marginBottom: '0.5rem'
                          }}
                        >
                          <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main, #1e293b)' }}>
                            Question {q.questionNumber || idx + 1}
                          </div>
                          <Badge variant="outline">{q.maxMarks} Marks</Badge>
                        </div>
                        <div
                          style={{
                            fontSize: '0.925rem',
                            color: '#334155',
                            lineHeight: 1.6,
                            whiteSpace: 'pre-wrap',
                            marginBottom: '0.75rem'
                          }}
                        >
                          {q.questionText}
                        </div>

                        {q.rubricCriteria && q.rubricCriteria.length > 0 && (
                          <div style={{ paddingTop: '0.5rem', borderTop: '1px dashed #cbd5e1' }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted, #64748b)', marginBottom: '0.35rem' }}>
                              EVALUATION RUBRIC CRITERIA:
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                              {q.rubricCriteria.map((r, rIdx) => (
                                <span
                                  key={r.id || rIdx}
                                  style={{
                                    fontSize: '0.75rem',
                                    backgroundColor: '#e2e8f0',
                                    color: '#334155',
                                    padding: '0.2rem 0.5rem',
                                    borderRadius: '4px'
                                  }}
                                >
                                  {r.criterionName} ({r.allocatedPoints} pts)
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Upload Answer Booklet */}
                <Card style={{ padding: '1.75rem' }}>
                  <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.2rem', fontWeight: 700 }}>
                    Upload Scanned Solution Booklet
                  </h3>
                  <StudentBookletUpload
                    examId={exam.id}
                    studentId={candidateStudentId}
                    submissionId={activeSubmissionId}
                    handleBookletUpload={handleBookletUpload}
                    disabled={isSubmitted}
                    onSubmissionComplete={(doc) => {
                      setSubmissionSummary({
                        answeredCount: questions.length,
                        unansweredCount: 0,
                        timeSpentSeconds: Math.floor((Date.now() - startTimeRef.current) / 1000)
                      });
                      setIsSubmitted(true);
                    }}
                  />
                </Card>
              </div>
            ) : (
            <div className="exam-interface-grid">
              {/* Left Column: Active Question & Bottom Navigation */}
              <div>
                <QuestionCard
                  question={currentQ}
                  currentIndex={currentIndex}
                  totalQuestions={questions.length}
                  selectedOption={answers[currentQ?.id]}
                  isMarkedForReview={markedForReview.includes(currentQ?.id)}
                  onSelectOption={handleSelectOption}
                  onClearOption={handleClearOption}
                  onToggleReview={handleToggleReview}
                  isSubmitted={isSubmitted}
                />

                {/* Bottom Navigation Controls */}
                <Card
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.875rem 1.25rem'
                  }}
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ChevronLeft}
                    disabled={currentIndex === 0}
                    onClick={handlePrev}
                  >
                    Previous Question
                  </Button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    {answers[currentQ?.id] && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={RotateCcw}
                        onClick={handleClearOption}
                      >
                        Clear
                      </Button>
                    )}

                    {currentIndex === questions.length - 1 ? (
                      <Button
                        variant="primary"
                        size="sm"
                        icon={Send}
                        onClick={() => setShowSubmitModal(true)}
                      >
                        Submit Exam
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={handleNext}
                      >
                        <span>Next Question</span>
                        <ChevronRight size={15} />
                      </Button>
                    )}
                  </div>
                </Card>
              </div>

              {/* Right Column: Question Navigator & Session Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <QuestionNavigator
                  totalQuestions={questions.length}
                  currentIndex={currentIndex}
                  answers={answers}
                  markedForReview={markedForReview}
                  questions={questions}
                  onSelectIndex={(idx) => setCurrentIndex(idx)}
                  isSubmitted={isSubmitted}
                />

                <Card style={{ padding: '1rem', fontSize: '0.8125rem' }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <User size={14} style={{ color: 'var(--primary)' }} />
                    Candidate Verification
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', color: 'var(--text-secondary)' }}>
                    <div>ID: <strong>{candidateId}</strong></div>
                    <div>Department: {user?.department || 'Computer Science'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.25rem' }}>
                      <ShieldCheck size={14} style={{ color: 'var(--success)' }} />
                      <span style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.75rem' }}>Monitored Session</span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
            )
          ) : submissionError ? (
            /* 3a. Submission Failure / Retry View */
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '1rem' }}>
              <Card style={{ maxWidth: '640px', width: '100%', padding: '2.5rem', textAlign: 'center' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--danger-subtle)',
                    color: 'var(--danger)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1.25rem'
                  }}
                >
                  <AlertTriangle size={32} />
                </div>

                <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  Submission Could Not Be Confirmed
                </h2>

                <p style={{ color: 'var(--danger)', fontSize: '0.925rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                  Submission could not be confirmed. Please check your connection and try again.
                </p>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8125rem', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                  Gateway / Server response: <em>{submissionError}</em>
                </p>

                {/* Retained Local Session Recovery Summary */}
                {submissionSummary && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '0.75rem',
                      backgroundColor: 'var(--surface-muted)',
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border)',
                      marginBottom: '1.25rem',
                      textAlign: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {submissionSummary.answeredCount}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        Recorded Answers
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {submissionSummary.unansweredCount}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        Unanswered
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary)' }}>
                        {Math.floor(submissionSummary.timeSpentSeconds / 60)}m {submissionSummary.timeSpentSeconds % 60}s
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        Elapsed Time
                      </div>
                    </div>
                  </div>
                )}

                <div
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.75rem 1rem',
                    marginBottom: '1.75rem',
                    textAlign: 'left'
                  }}
                >
                  <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    Your recorded responses are safely retained in this session. However, the examination cannot be marked as completed until the backend Submission Service acknowledges receipt.
                  </p>
                </div>

                {/* Failure Recovery Actions */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Button
                    variant="primary"
                    icon={RotateCcw}
                    disabled={isSubmitting}
                    onClick={() => handleSubmitExam(isAutoSubmitted)}
                  >
                    {isSubmitting ? 'Retrying Submission...' : 'Retry Submission'}
                  </Button>

                  <Button
                    variant="secondary"
                    disabled={isSubmitting}
                    onClick={() => setSubmissionError(null)}
                  >
                    Return to Answers
                  </Button>
                </div>
              </Card>
            </div>
          ) : (
            /* 3b. Post-Submission Confirmation View (Only shown when backend confirms success) */
            <div style={{ display: 'flex', justifyContent: 'center', paddingTop: '1rem' }}>
              <Card style={{ maxWidth: '640px', width: '100%', padding: '2.5rem', textAlign: 'center' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--success-subtle)',
                    color: 'var(--success)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1.25rem'
                  }}
                >
                  <CheckCircle2 size={32} />
                </div>

                <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                  {isAutoSubmitted
                    ? 'Time Expired — Examination Auto-Submitted'
                    : 'Examination Submitted Successfully'}
                </h2>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.75rem', lineHeight: 1.5 }}>
                  {isAutoSubmitted
                    ? 'The allocated examination duration reached zero. All recorded responses have been locked and confirmed by the server.'
                    : 'Your answers have been recorded in the assessment repository and confirmed by the server. All questions are now locked.'}
                </p>

                {/* Submission Metrics Grid */}
                {submissionSummary && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: '0.75rem',
                      backgroundColor: 'var(--surface-muted)',
                      padding: '1.25rem',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border)',
                      marginBottom: '1.75rem',
                      textAlign: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--success)' }}>
                        {submissionSummary.answeredCount}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        Answered
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--secondary)' }}>
                        {submissionSummary.unansweredCount}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        Unanswered
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--primary)' }}>
                        {Math.floor(submissionSummary.timeSpentSeconds / 60)}m {submissionSummary.timeSpentSeconds % 60}s
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        Time Spent
                      </div>
                    </div>
                  </div>
                )}

                {/* Frontend Submission Notice */}
                <div
                  style={{
                    backgroundColor: 'var(--surface-subtle)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.875rem 1rem',
                    marginBottom: '2rem',
                    textAlign: 'left'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                    <Badge variant="secondary">Evaluation Engine Notice</Badge>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    Your response sheet has been confirmed by the Submission Service and your exam assignment has been marked as completed.
                  </p>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Button
                    variant="secondary"
                    onClick={() => navigate('/student/exams')}
                  >
                    Browse Available Exams
                  </Button>

                  <Button
                    variant="primary"
                    onClick={() => navigate('/student')}
                  >
                    Return to Student Dashboard
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      </main>

      {/* 4. Manual Submission Confirmation Modal */}
      <Modal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Confirm Examination Submission"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowSubmitModal(false)}
            >
              Resume Exam
            </Button>
            <Button
              variant="danger"
              size="sm"
              icon={Send}
              disabled={isSubmitting}
              onClick={() => handleSubmitExam(false)}
            >
              {isSubmitting ? 'Submitting Responses...' : 'Confirm & Submit Final Answers'}
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5 }}>
            Are you sure you want to submit your examination? Once submitted, your answers will be locked and can no longer be edited.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              textAlign: 'center',
              gap: '0.75rem',
              backgroundColor: 'var(--surface-muted)',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)'
            }}
          >
            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--success)' }}>
                {answeredCount}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Answered</div>
            </div>

            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--secondary)' }}>
                {unansweredCount}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Unanswered</div>
            </div>

            <div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--review)' }}>
                {reviewCount}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Review Flags</div>
            </div>
          </div>

          {unansweredCount > 0 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'var(--warning-subtle)',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--warning-border)',
                color: '#92400e',
                fontSize: '0.8125rem'
              }}
            >
              <AlertTriangle size={16} style={{ flexShrink: 0 }} />
              <span>You still have {unansweredCount} unanswered questions remaining.</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
