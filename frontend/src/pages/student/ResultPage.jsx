import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { ResultCard } from '../../components/exam/ResultCard';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { evaluationService } from '../../services/evaluationService';
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Award,
  HelpCircle,
  Check,
  ShieldAlert,
  Clock,
  Quote,
  FileCheck
} from 'lucide-react';

export const ResultPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  const autoSubmitted = location.state?.autoSubmitted || false;

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const studentId = user?.role === 'STUDENT' ? String(user?.studentId || user?.identifier || user?.id || '') : null;
        let data = null;
        try {
          data = await evaluationService.getResultById(id, studentId);
          // If this is part of a HYBRID exam, load the combined hybrid evaluation
          if (data && data.examId && studentId) {
            try {
              const examDetails = await examService.getExamById(data.examId);
              if (examDetails?.examType === 'HYBRID') {
                const hybridData = await evaluationService.getHybridEvaluation(data.examId, studentId, true);
                if (hybridData) {
                  hybridData.isHybrid = true;
                  hybridData.examTitle = examDetails.title;
                  hybridData.subject = examDetails.subject;
                  data = hybridData;
                }
              }
            } catch (hybridErr) {
              console.warn('Hybrid evaluation lookup skipped, displaying MCQ result', hybridErr);
            }
          }
        } catch (mcqErr) {
          // Try descriptive evaluation next
          try {
            data = await evaluationService.getDescriptiveEvaluationById(id, Boolean(studentId));
            if (data) {
              data.isDescriptive = true;
            }
          } catch {
            // Try hybrid evaluation using id as examId
            try {
              if (studentId) {
                data = await evaluationService.getHybridEvaluation(id, studentId, true);
                if (data) {
                  data.isHybrid = true;
                }
              } else {
                throw mcqErr;
              }
            } catch {
              throw mcqErr;
            }
          }
        }
        const currentStudentId = String(user?.studentId || user?.identifier || user?.id || '');
        if (user && user.role === 'STUDENT' && data && data.studentId && String(data.studentId) !== currentStudentId && String(data.studentId) !== String(user.id)) {
          setUnauthorized(true);
          setResult(null);
        } else {
          setResult(data);
        }
      } catch (err) {
        if (err.message && err.message.includes('Unauthorized')) {
          setUnauthorized(true);
        }
        console.error('Failed to load result', err);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id, user]);

  if (loading) {
    return (
      <div className="app-layout">
        <Navbar />
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <h3>Loading examination result...</h3>
          <p style={{ color: 'var(--text-muted)' }}>Retrieving evaluation record</p>
        </div>
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="app-layout">
        <Navbar />
        <div className="container" style={{ padding: '4rem', textAlign: 'center' }}>
          <ShieldAlert size={48} style={{ color: 'var(--danger)', margin: '0 auto 1rem' }} />
          <h2>Access Denied</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            You do not have authorization to view another candidate's examination result.
          </p>
          <Button variant="primary" onClick={() => navigate('/student/results')}>
            Return to My Results
          </Button>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="app-layout">
        <Navbar />
        <div className="container" style={{ padding: '4rem', textAlign: 'center' }}>
          <h2>Result Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            We could not retrieve an evaluation record with ID: {id}
          </p>
          <Button variant="primary" onClick={() => navigate('/student')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Navbar />
      <div className="container" style={{ maxWidth: '960px', padding: '2.5rem 1.5rem' }}>
        {/* Navigation Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <Link
            to="/student"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: 'var(--secondary)'
            }}
          >
            <ArrowLeft size={16} /> Back to Student Dashboard
          </Link>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              variant="outline"
              size="sm"
              icon={Award}
              onClick={() => navigate('/student/results')}
            >
              All My Results
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={BookOpen}
              onClick={() => navigate('/student/exams')}
            >
              Take Another Exam
            </Button>
          </div>
        </div>

        {/* Notice if auto-submitted */}
        {autoSubmitted && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              backgroundColor: 'var(--warning-light)',
              border: '1px solid var(--warning-border)',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              color: '#92400e',
              fontSize: '0.875rem',
              marginBottom: '1.5rem'
            }}
          >
            <AlertCircle size={20} />
            <span>
              <strong>Notice:</strong> Your examination was automatically submitted when the countdown timer expired.
            </span>
          </div>
        )}

        {/* HYBRID / Descriptive / MCQ Result Rendering */}
        {result.isHybrid ? (
          /* ── HYBRID RESULT VIEW ── */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Combined Score Banner */}
            <div className="card" style={{ padding: '2rem', borderTop: `4px solid ${result.finalResultAvailable ? 'var(--primary)' : '#eab308'}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <Badge variant="primary">Hybrid Examination</Badge>
                {result.finalResultAvailable
                  ? <Badge variant="success">FINAL RESULT RELEASED</Badge>
                  : <Badge variant="warning">PENDING FACULTY APPROVAL</Badge>}
              </div>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.25rem' }}>Combined Examination Result</h2>

              {result.finalResultAvailable ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1.25rem' }}>
                  <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>MCQ Score</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{result.mcqScore ?? '—'} / {result.mcqMaxMarks ?? '—'}</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: 'var(--surface-muted)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Descriptive Score</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>{result.descriptiveScore ?? '—'} / {result.descriptiveMaxMarks ?? '—'}</div>
                  </div>
                  <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: Number(result.combinedPercentage) >= 50 ? 'var(--success-subtle, #ecfdf5)' : 'var(--danger-subtle)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Combined Total</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: Number(result.combinedPercentage) >= 50 ? 'var(--success)' : 'var(--danger)' }}>
                      {result.combinedScore} / {result.combinedMaxMarks}
                    </div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>{result.combinedPercentage}%</div>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '1rem', color: 'var(--text-secondary)', fontSize: '0.925rem', lineHeight: 1.5 }}>
                  <Clock size={16} style={{ display: 'inline', marginRight: '0.35rem', verticalAlign: 'middle', color: '#eab308' }} />
                  {result.mcqComplete && !result.descriptiveApproved
                    ? 'Your MCQ section has been graded. The descriptive answer booklet is awaiting faculty review and approval. The combined final result will be released once approved.'
                    : !result.mcqComplete
                      ? 'Your MCQ evaluation is pending. Please contact your instructor if you believe this is an error.'
                      : 'Your result is being processed.'}
                </div>
              )}
            </div>

            {/* MCQ Section Summary */}
            {result.mcqEvaluation && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Badge variant="outline">MCQ Section</Badge>
                  {result.mcqComplete ? <Badge variant="success">COMPLETED</Badge> : <Badge variant="secondary">PENDING</Badge>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Score</div>
                    <div style={{ fontWeight: 700 }}>{result.mcqEvaluation.score ?? '—'} / {result.mcqEvaluation.totalMarks ?? '—'}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Percentage</div>
                    <div style={{ fontWeight: 700 }}>{result.mcqEvaluation.percentage ?? '—'}%</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Questions</div>
                    <div style={{ fontWeight: 700 }}>{result.mcqEvaluation.answers?.length ?? '—'}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Descriptive Section Summary */}
            {result.descriptiveEvaluation && (
              <div className="card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Badge variant="outline">Descriptive Section</Badge>
                  <Badge variant={result.descriptiveApproved ? 'success' : 'warning'}>
                    {result.descriptiveEvaluation.evaluationStatus || 'PENDING'}
                  </Badge>
                </div>
                {result.descriptiveApproved ? (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Score Awarded</div>
                        <div style={{ fontWeight: 700 }}>{result.descriptiveEvaluation.totalScore} / {result.descriptiveEvaluation.maxTotalMarks}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Percentage</div>
                        <div style={{ fontWeight: 700 }}>{result.descriptiveEvaluation.percentage}%</div>
                      </div>
                    </div>
                    {result.descriptiveEvaluation.overallFeedback && (
                      <div style={{ padding: '0.75rem', backgroundColor: 'var(--surface-muted)', borderRadius: 'var(--radius-md)', fontSize: '0.875rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                        "{result.descriptiveEvaluation.overallFeedback}"
                      </div>
                    )}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    {result.descriptiveEvaluation.overallFeedback || 'Your answer booklet evaluation is currently undergoing faculty review. Marks will be visible once approved.'}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : result.isDescriptive ? (
          <div>
            {!result.publishedToStudent ? (
              <div className="card" style={{ padding: '3rem', textAlign: 'center', backgroundColor: '#fff', marginBottom: '2rem' }}>
                <Clock size={48} style={{ color: '#eab308', margin: '0 auto 1rem' }} />
                <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                  Answer Booklet Under Faculty Review
                </h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '520px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
                  {result.overallFeedback ||
                    'Your answer booklet evaluation is currently undergoing faculty review and official approval. Official marks and detailed rubric feedback will be visible once approved by your instructor.'}
                </p>
                <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                  <Badge variant="warning">UNDER FACULTY REVIEW</Badge>
                  <Badge variant="outline">Booklet ID #{result.documentId}</Badge>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', marginBottom: '2rem' }}>
                {/* Performance Header Card */}
                <div className="card" style={{ padding: '2rem', borderTop: '4px solid var(--primary)' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <Badge variant="success">APPROVED GRADE</Badge>
                        <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                          Approved by Faculty #{result.approvedByFacultyId} &bull;{' '}
                          {result.approvalTimestamp ? new Date(result.approvalTimestamp).toLocaleDateString() : 'Recent'}
                        </span>
                      </div>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0.25rem 0' }}>
                        Official Descriptive Evaluation
                      </h2>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                        Candidate ID: {result.studentId} &bull; Examination #{result.examId}
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '2.25rem', fontWeight: 900, color: 'var(--primary)' }}>
                        {result.totalScore}{' '}
                        <span style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                          / {result.maxTotalMarks}
                        </span>
                      </div>
                      <Badge variant={result.percentage >= 50 ? 'success' : 'danger'}>
                        {result.percentage}% Score &bull; {result.percentage >= 50 ? 'PASSED' : 'NEEDS IMPROVEMENT'}
                      </Badge>
                    </div>
                  </div>

                  {result.overallFeedback && (
                    <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                        FACULTY FEEDBACK:
                      </div>
                      <p style={{ margin: 0, fontSize: '0.925rem', color: '#334155' }}>
                        {result.overallFeedback}
                      </p>
                    </div>
                  )}
                </div>

                {/* Question and Rubric Breakdown */}
                {result.items && result.items.length > 0 && (
                  <div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1rem' }}>
                      Question & Rubric Evaluation Breakdown
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                      {result.items.map((item, idx) => {
                        const marks = item.facultyOverrideMarks !== null ? item.facultyOverrideMarks : item.awardedMarks;
                        return (
                          <div key={item.id || idx} className="card" style={{ padding: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                                Question {item.questionNumber || idx + 1}
                              </h4>
                              <Badge variant="primary">
                                {marks} / {item.maxMarks} Marks
                              </Badge>
                            </div>

                            {item.facultyFeedback && (
                              <div style={{ backgroundColor: '#f0fdf4', borderLeft: '3px solid #16a34a', padding: '0.65rem 0.85rem', borderRadius: '0 6px 6px 0', fontSize: '0.85rem', color: '#166534', marginBottom: '1rem' }}>
                                <strong>Instructor Comment:</strong> {item.facultyFeedback}
                              </div>
                            )}

                            {item.rubricEvaluations && item.rubricEvaluations.length > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {item.rubricEvaluations.map((r, rIdx) => {
                                  const rPoints = r.facultyOverridePoints !== null ? r.facultyOverridePoints : r.awardedPoints;
                                  return (
                                    <div key={r.id || rIdx} style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                                        <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{r.criterionName}</span>
                                        <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--primary)' }}>
                                          {rPoints} / {r.allocatedPoints} pts
                                        </span>
                                      </div>
                                      {r.aiReasoning && (
                                        <p style={{ margin: '0.25rem 0', fontSize: '0.8125rem', color: '#475569' }}>
                                          {r.aiReasoning}
                                        </p>
                                      )}
                                      {r.evidenceQuote && (
                                        <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#0f766e', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                          <Quote size={12} />
                                          <span>&ldquo;{r.evidenceQuote}&rdquo;</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Main Performance Result Card */}
            <div style={{ marginBottom: '2.5rem' }}>
              <ResultCard result={result} />
            </div>

        {/* Detailed Question-by-Question Review */}
        {result.questionReview && result.questionReview.length > 0 && (
          <div>
            <div style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Detailed Solution & Question Breakdown
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Review your submitted answers alongside the verified evaluation engine keys
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {result.questionReview.map((item, idx) => {
                const isCorrect = item.isCorrect;
                const isUnanswered = !item.selectedOption;

                return (
                  <div
                    key={item.questionId || idx}
                    className="card"
                    style={{
                      padding: '1.5rem',
                      borderLeft: `5px solid ${
                        isCorrect
                          ? 'var(--success)'
                          : isUnanswered
                          ? 'var(--border-dark)'
                          : 'var(--danger)'
                      }`
                    }}
                  >
                    {/* Header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.75rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                          Q{idx + 1}.
                        </span>
                        <Badge
                          variant={
                            isCorrect ? 'success' : isUnanswered ? 'secondary' : 'danger'
                          }
                        >
                          {isCorrect
                            ? `Correct (+${item.marks} marks)`
                            : isUnanswered
                            ? 'Unanswered (0 marks)'
                            : 'Incorrect (0 marks)'}
                        </Badge>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Question ID: {item.questionId}
                      </div>
                    </div>

                    {/* Question text */}
                    <p
                      style={{
                        fontWeight: 600,
                        fontSize: '0.95rem',
                        color: 'var(--text-main)',
                        marginBottom: '1rem',
                        lineHeight: 1.4
                      }}
                    >
                      {item.questionText}
                    </p>

                    {/* Options status */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                      {item.options?.map((opt) => {
                        const isChosen = item.selectedOption === opt.id;
                        const isThisCorrect = item.correctOption === opt.id;

                        let border = 'var(--border)';
                        let bg = 'var(--surface)';

                        if (isThisCorrect) {
                          border = 'var(--success)';
                          bg = 'var(--success-light)';
                        } else if (isChosen && !isThisCorrect) {
                          border = 'var(--danger)';
                          bg = 'var(--danger-light)';
                        }

                        return (
                          <div
                            key={opt.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0.65rem 0.85rem',
                              borderRadius: 'var(--radius-sm)',
                              border: `1px solid ${border}`,
                              backgroundColor: bg,
                              fontSize: '0.85rem'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <strong style={{ minWidth: '20px' }}>{opt.id}.</strong>
                              <span>{opt.text}</span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 700 }}>
                              {isChosen && (
                                <span style={{ color: isThisCorrect ? 'var(--success)' : 'var(--danger)' }}>
                                  [Your Answer]
                                </span>
                              )}
                              {isThisCorrect && (
                                <span style={{ color: '#065f46', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                  <Check size={14} /> Correct Key
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation */}
                    {item.explanation && (
                      <div
                        style={{
                          backgroundColor: 'var(--surface-alt)',
                          padding: '0.75rem 1rem',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.8rem',
                          color: 'var(--secondary)',
                          lineHeight: 1.5,
                          borderLeft: '3px solid var(--primary)'
                        }}
                      >
                        <strong>Explanation: </strong>
                        {item.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
};
