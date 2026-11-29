import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Input } from '../../components/ui/Input';
import { evaluationService } from '../../services/evaluationService';
import { submissionService } from '../../services/submissionService';
import { examService } from '../../services/examService';
import {
  FileText,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  CheckCircle,
  Clock,
  Sparkles,
  Award,
  AlertCircle,
  HelpCircle,
  Save,
  Send,
  Eye,
  Loader2,
  ArrowLeft,
  Quote
} from 'lucide-react';

export const DescriptiveGradingStudio = () => {
  const { examId, studentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Domain data
  const [exam, setExam] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [documentInfo, setDocumentInfo] = useState(null);

  // Booklet Viewer State
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(100);

  // Faculty Override State
  const [overallFeedback, setOverallFeedback] = useState('');
  // Map of questionNumber -> { overrideMarks, feedback, rubricOverrides: { [criterionName]: points } }
  const [overrides, setOverrides] = useState({});

  useEffect(() => {
    const loadStudioData = async () => {
      try {
        setLoading(true);
        setError('');

        const [examData, docData] = await Promise.all([
          examService.getExamById(examId),
          submissionService.getAnswerSheetDocument(examId, studentId)
        ]);

        setExam(examData);
        setDocumentInfo(docData);

        // Attempt to fetch evaluation
        let evalData = null;
        try {
          evalData = await evaluationService.getDescriptiveEvaluation(examId, studentId, false);
          setEvaluation(evalData);
          setOverallFeedback(evalData.overallFeedback || '');

          // Initialize override state from existing evaluation
          const initialOverrides = {};
          if (evalData.items) {
            evalData.items.forEach((item) => {
              const rubricMap = {};
              if (item.rubricEvaluations) {
                item.rubricEvaluations.forEach((r) => {
                  rubricMap[r.criterionName] = r.facultyOverridePoints !== null ? r.facultyOverridePoints : r.awardedPoints;
                });
              }
              initialOverrides[item.questionNumber] = {
                overrideMarks: item.facultyOverrideMarks !== null ? item.facultyOverrideMarks : item.awardedMarks,
                feedback: item.facultyFeedback || '',
                rubricOverrides: rubricMap
              };
            });
          }
          setOverrides(initialOverrides);
        } catch (err) {
          // If evaluation hasn't been triggered yet, it's ok
        }
      } catch (err) {
        console.error('Failed to load descriptive grading studio data', err);
        setError(err.response?.data?.message || err.message || 'Failed to load grading studio data.');
      } finally {
        setLoading(false);
      }
    };

    if (examId && studentId) {
      loadStudioData();
    }
  }, [examId, studentId]);

  const handleTriggerEvaluation = async () => {
    try {
      setSaving(true);
      setError('');
      const newEval = await evaluationService.triggerDescriptiveEvaluation(examId, studentId);
      setEvaluation(newEval);
      setOverallFeedback(newEval.overallFeedback || '');

      const initialOverrides = {};
      if (newEval.items) {
        newEval.items.forEach((item) => {
          const rubricMap = {};
          if (item.rubricEvaluations) {
            item.rubricEvaluations.forEach((r) => {
              rubricMap[r.criterionName] = r.awardedPoints;
            });
          }
          initialOverrides[item.questionNumber] = {
            overrideMarks: item.awardedMarks,
            feedback: '',
            rubricOverrides: rubricMap
          };
        });
      }
      setOverrides(initialOverrides);
      setSuccessMessage('AI Multimodal Evaluation completed successfully!');
    } catch (err) {
      console.error('Trigger evaluation error', err);
      setError('AI Evaluation failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleRubricScoreChange = (qNum, criterionName, val, maxPoints) => {
    const numVal = val === '' ? '' : Math.min(Number(maxPoints), Math.max(0, Number(val)));
    setOverrides((prev) => {
      const qState = prev[qNum] || { overrideMarks: 0, feedback: '', rubricOverrides: {} };
      const updatedRubrics = { ...qState.rubricOverrides, [criterionName]: numVal };

      // Sum rubric scores to update question marks
      const sum = Object.values(updatedRubrics).reduce((acc, curr) => acc + (Number(curr) || 0), 0);

      return {
        ...prev,
        [qNum]: {
          ...qState,
          overrideMarks: Number(sum.toFixed(2)),
          rubricOverrides: updatedRubrics
        }
      };
    });
  };

  const handleQuestionMarksChange = (qNum, val, maxMarks) => {
    const numVal = val === '' ? '' : Math.min(Number(maxMarks), Math.max(0, Number(val)));
    setOverrides((prev) => {
      const qState = prev[qNum] || { overrideMarks: 0, feedback: '', rubricOverrides: {} };
      return {
        ...prev,
        [qNum]: {
          ...qState,
          overrideMarks: numVal
        }
      };
    });
  };

  const handleQuestionFeedbackChange = (qNum, feedback) => {
    setOverrides((prev) => {
      const qState = prev[qNum] || { overrideMarks: 0, feedback: '', rubricOverrides: {} };
      return {
        ...prev,
        [qNum]: {
          ...qState,
          feedback
        }
      };
    });
  };

  // Calculate live total marks based on current overrides
  const calculateLiveTotal = () => {
    if (!evaluation || !evaluation.items) return 0;
    return evaluation.items.reduce((acc, item) => {
      const qState = overrides[item.questionNumber];
      const marks = qState && qState.overrideMarks !== '' && qState.overrideMarks !== undefined
        ? Number(qState.overrideMarks)
        : (item.facultyOverrideMarks !== null ? Number(item.facultyOverrideMarks) : Number(item.awardedMarks || 0));
      return acc + marks;
    }, 0);
  };

  const handleSaveReview = async (shouldApprove = false) => {
    if (!evaluation) return;
    setSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const questionOverridesList = Object.entries(overrides).map(([qNum, state]) => ({
        questionNumber: Number(qNum),
        facultyOverrideMarks: state.overrideMarks !== '' ? Number(state.overrideMarks) : null,
        facultyFeedback: state.feedback || null,
        rubricOverrides: Object.entries(state.rubricOverrides || {}).map(([cName, points]) => ({
          criterionName: cName,
          facultyOverridePoints: points !== '' ? Number(points) : null
        }))
      }));

      const payload = {
        overallFeedback,
        approve: false,
        questionOverrides: questionOverridesList
      };

      // 1. Save overrides & recalculate provisional totals
      let updated = await evaluationService.reviewDescriptiveEvaluation(evaluation.id, payload);

      // 2. If approving, invoke the explicit approval endpoint
      if (shouldApprove) {
        updated = await evaluationService.approveDescriptiveEvaluation(evaluation.id);
        setSuccessMessage('Evaluation APPROVED and official grades published to candidate!');
      } else {
        setSuccessMessage('Faculty review draft saved successfully.');
      }

      setEvaluation(updated);
    } catch (err) {
      console.error('Save review error', err);
      setError(err.response?.data?.message || err.message || 'Failed to save review.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="app-layout">
        <Navbar />
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <h3>Loading Descriptive Grading Studio...</h3>
          <p style={{ color: 'var(--text-muted)' }}>Retrieving booklet pages, rubrics, and AI evaluation</p>
        </div>
      </div>
    );
  }

  const pages = documentInfo?.pages || [];
  const currentPage = pages[currentPageIndex];
  const liveTotal = calculateLiveTotal();
  const maxTotal = evaluation?.maxTotalMarks || exam?.totalMarks || 100;
  const livePercentage = maxTotal > 0 ? ((liveTotal / maxTotal) * 100).toFixed(1) : 0;

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content" style={{ padding: '1.5rem', maxWidth: '100%' }}>
          {/* Top Bar Header */}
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(-1)}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                >
                  <ArrowLeft size={16} />
                  Back
                </Button>
                <Badge variant="primary">Descriptive Grading Studio</Badge>
                {evaluation?.evaluationStatus === 'APPROVED' && <Badge variant="success">APPROVED</Badge>}
                {evaluation?.evaluationStatus === 'FACULTY_REVIEWED' && <Badge variant="warning">FACULTY REVIEWED</Badge>}
                {evaluation?.evaluationStatus === 'DRAFT_AI' && <Badge variant="secondary">AI DRAFT</Badge>}
                {!evaluation && <Badge variant="outline">PENDING EVALUATION</Badge>}
              </div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0.25rem 0' }}>
                {exam?.title || `Exam #${examId}`}
              </h1>
              <div style={{ fontSize: '0.875rem', color: 'var(--text-muted, #64748b)' }}>
                Candidate ID: <strong style={{ color: 'var(--text-main, #1e293b)' }}>{studentId}</strong> &bull; Booklet: {documentInfo?.originalFilename || 'N/A'} ({pages.length} Pages)
              </div>
            </div>

            {/* Quick Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {!evaluation && (
                <Button
                  variant="primary"
                  onClick={handleTriggerEvaluation}
                  disabled={saving}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                  Run AI Multimodal Evaluation
                </Button>
              )}
              {evaluation && (
                <>
                  <Button
                    variant="outline"
                    onClick={() => handleSaveReview(false)}
                    disabled={saving}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                  >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    Save Review Draft
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => handleSaveReview(true)}
                    disabled={saving}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      backgroundColor: '#16a34a',
                      borderColor: '#16a34a'
                    }}
                  >
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                    Approve & Release Grade
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Feedback & Alert messages */}
          {error && (
            <div
              style={{
                padding: '0.875rem 1rem',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid #ef4444',
                borderRadius: '8px',
                color: '#b91c1c',
                fontSize: '0.875rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}
          {successMessage && (
            <div
              style={{
                padding: '0.875rem 1rem',
                backgroundColor: 'rgba(34, 197, 94, 0.1)',
                border: '1px solid #22c55e',
                borderRadius: '8px',
                color: '#15803d',
                fontSize: '0.875rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <CheckCircle size={18} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Studio Split Grid (Left: Answer Booklet Viewer, Right: Rubric & Scoring) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(450px, 1.1fr) minmax(400px, 0.9fr)',
              gap: '1.5rem',
              alignItems: 'start'
            }}
          >
            {/* Left Column: Booklet Page Viewer */}
            <Card style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '0.75rem',
                  borderBottom: '1px solid var(--border-color, #e2e8f0)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPageIndex === 0}
                    onClick={() => setCurrentPageIndex((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft size={16} />
                  </Button>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>
                    Page {pages.length > 0 ? currentPageIndex + 1 : 0} of {pages.length}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPageIndex >= pages.length - 1}
                    onClick={() => setCurrentPageIndex((p) => Math.min(pages.length - 1, p + 1))}
                  >
                    <ChevronRight size={16} />
                  </Button>
                </div>

                {/* Zoom Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setZoomLevel((z) => Math.max(50, z - 20))}
                    title="Zoom Out"
                  >
                    <ZoomOut size={14} />
                  </Button>
                  <span style={{ fontSize: '0.75rem', minWidth: '40px', textAlign: 'center' }}>
                    {zoomLevel}%
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setZoomLevel((z) => Math.min(250, z + 20))}
                    title="Zoom In"
                  >
                    <ZoomIn size={14} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setZoomLevel(100)}
                    title="Reset Zoom"
                  >
                    <RotateCcw size={14} />
                  </Button>
                  {documentInfo?.id && (
                    <a
                      href={`/api/submissions/descriptive/${documentInfo.id}/download`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ textDecoration: 'none' }}
                    >
                      <Button variant="outline" size="sm" title="Download Original">
                        <Download size={14} />
                      </Button>
                    </a>
                  )}
                </div>
              </div>

              {/* Booklet Page Display */}
              <div
                style={{
                  height: '750px',
                  overflow: 'auto',
                  backgroundColor: '#334155',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'center',
                  padding: '1rem'
                }}
              >
                {documentInfo?.id && currentPage ? (
                  <img
                    src={submissionService.getPageImageUrl(documentInfo.id, currentPage.pageNumber)}
                    alt={`Page ${currentPage.pageNumber}`}
                    style={{
                      width: `${zoomLevel}%`,
                      maxWidth: 'none',
                      transition: 'width 0.2s ease',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.4)',
                      borderRadius: '4px'
                    }}
                  />
                ) : (
                  <div style={{ color: '#94a3b8', margin: 'auto' }}>
                    No rasterized booklet pages available.
                  </div>
                )}
              </div>
            </Card>

            {/* Right Column: AI Rubric Breakdown & Faculty Review Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Score Metric Card */}
              <Card style={{ padding: '1.25rem', backgroundColor: 'var(--bg-card, #ffffff)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #64748b)', fontWeight: 600 }}>
                      TOTAL EVALUATION SCORE
                    </div>
                    <div style={{ fontSize: '1.875rem', fontWeight: 800, color: 'var(--primary, #2563eb)' }}>
                      {liveTotal.toFixed(2)}{' '}
                      <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>
                        / {maxTotal} Marks
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <Badge variant={livePercentage >= 50 ? 'success' : 'danger'}>
                      {livePercentage}% Performance
                    </Badge>
                    {evaluation?.evaluatedByModel && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #94a3b8)', marginTop: '0.25rem' }}>
                        Evaluated by: {evaluation.evaluatedByModel}
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              {/* Question Rubric Accordions */}
              {evaluation?.items?.map((item) => {
                const qNum = item.questionNumber;
                const qState = overrides[qNum] || {
                  overrideMarks: item.facultyOverrideMarks !== null ? item.facultyOverrideMarks : item.awardedMarks,
                  feedback: item.facultyFeedback || '',
                  rubricOverrides: {}
                };

                return (
                  <Card key={item.id || qNum} style={{ padding: '1.25rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '1rem',
                        marginBottom: '0.75rem'
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                            Question {qNum}
                          </h4>
                          <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #64748b)' }}>
                            (Max: {item.maxMarks} Marks)
                          </span>
                        </div>
                      </div>

                      {/* Question Marks Override Input */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted, #64748b)' }}>
                          Awarded:
                        </span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={item.maxMarks}
                          value={qState.overrideMarks}
                          onChange={(e) => handleQuestionMarksChange(qNum, e.target.value, item.maxMarks)}
                          style={{
                            width: '80px',
                            padding: '0.35rem 0.5rem',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            fontWeight: 700,
                            textAlign: 'center',
                            fontSize: '0.95rem'
                          }}
                        />
                      </div>
                    </div>

                    {/* AI Feedback Summary */}
                    {item.aiFeedback && (
                      <div
                        style={{
                          backgroundColor: '#f8fafc',
                          borderLeft: '3px solid var(--primary, #2563eb)',
                          padding: '0.75rem 1rem',
                          borderRadius: '0 6px 6px 0',
                          fontSize: '0.875rem',
                          color: '#334155',
                          marginBottom: '1rem'
                        }}
                      >
                        <div style={{ fontWeight: 600, fontSize: '0.75rem', color: 'var(--primary, #2563eb)', marginBottom: '0.25rem' }}>
                          AI SYNTHESIS & RATIONALE:
                        </div>
                        {item.aiFeedback}
                      </div>
                    )}

                    {/* Rubric Criteria Breakdown */}
                    {item.rubricEvaluations && item.rubricEvaluations.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.75rem' }}>
                        <div style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--text-muted, #475569)' }}>
                          RUBRIC CRITERIA EVALUATION:
                        </div>
                        {item.rubricEvaluations.map((rubric) => {
                          const currentPoints =
                            qState.rubricOverrides[rubric.criterionName] !== undefined
                              ? qState.rubricOverrides[rubric.criterionName]
                              : (rubric.facultyOverridePoints !== null ? rubric.facultyOverridePoints : rubric.awardedPoints);

                          return (
                            <div
                              key={rubric.id || rubric.criterionName}
                              style={{
                                padding: '0.75rem',
                                border: '1px solid var(--border-color, #e2e8f0)',
                                borderRadius: '6px',
                                backgroundColor: '#ffffff'
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                                  {rubric.criterionName}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    max={rubric.allocatedPoints}
                                    value={currentPoints}
                                    onChange={(e) =>
                                      handleRubricScoreChange(qNum, rubric.criterionName, e.target.value, rubric.allocatedPoints)
                                    }
                                    style={{
                                      width: '65px',
                                      padding: '0.25rem 0.4rem',
                                      borderRadius: '4px',
                                      border: '1px solid var(--border-color, #cbd5e1)',
                                      textAlign: 'center',
                                      fontSize: '0.875rem',
                                      fontWeight: 600
                                    }}
                                  />
                                  <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted, #64748b)' }}>
                                    / {rubric.allocatedPoints} pts
                                  </span>
                                </div>
                              </div>

                              {/* AI Reasoning */}
                              {rubric.aiReasoning && (
                                <p style={{ margin: '0.25rem 0', fontSize: '0.8125rem', color: '#475569' }}>
                                  {rubric.aiReasoning}
                                </p>
                              )}

                              {/* Evidence Quote from student sheet */}
                              {rubric.evidenceQuote && (
                                <div
                                  style={{
                                    marginTop: '0.35rem',
                                    fontSize: '0.75rem',
                                    color: '#0f766e',
                                    backgroundColor: '#f0fdfa',
                                    padding: '0.4rem 0.6rem',
                                    borderRadius: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.35rem'
                                  }}
                                >
                                  <Quote size={12} />
                                  <span>Cited Evidence: &ldquo;{rubric.evidenceQuote}&rdquo;</span>
                                </div>
                              )}

                              {/* Deductions applied */}
                              {rubric.deductionsApplied && (
                                <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#b91c1c' }}>
                                  Deduction note: {rubric.deductionsApplied}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Faculty Feedback for Question */}
                    <div style={{ marginTop: '0.75rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted, #64748b)' }}>
                        Faculty Remarks for Question {qNum}:
                      </label>
                      <input
                        type="text"
                        placeholder="Add specific comments or corrections for candidate..."
                        value={qState.feedback}
                        onChange={(e) => handleQuestionFeedbackChange(qNum, e.target.value)}
                        style={{
                          width: '100%',
                          marginTop: '0.25rem',
                          padding: '0.45rem 0.65rem',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color, #cbd5e1)',
                          fontSize: '0.8125rem'
                        }}
                      />
                    </div>
                  </Card>
                );
              })}

              {/* Overall Faculty Feedback Card */}
              {evaluation && (
                <Card style={{ padding: '1.25rem' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '1rem', fontWeight: 700 }}>
                    Overall Faculty Feedback & Review Notes
                  </h4>
                  <textarea
                    rows={3}
                    placeholder="Provide overarching examination feedback to the candidate..."
                    value={overallFeedback}
                    onChange={(e) => setOverallFeedback(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      fontSize: '0.875rem',
                      fontFamily: 'inherit'
                    }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem', gap: '0.75rem' }}>
                    <Button
                      variant="outline"
                      onClick={() => handleSaveReview(false)}
                      disabled={saving}
                    >
                      Save Review Draft
                    </Button>
                    <Button
                      variant="primary"
                      onClick={() => handleSaveReview(true)}
                      disabled={saving}
                      style={{ backgroundColor: '#16a34a', borderColor: '#16a34a' }}
                    >
                      Approve & Release Grade
                    </Button>
                  </div>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
