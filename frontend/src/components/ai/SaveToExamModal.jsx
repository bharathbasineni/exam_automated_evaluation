import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  examService,
  validateQuestionForPersistence,
  calculateNextQuestionNumber
} from '../../services/examService';
import {
  Save,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  RotateCcw,
  Loader2,
  Clock,
  Info,
  Check,
  X,
  FileQuestion,
  ChevronRight
} from 'lucide-react';

export const SaveToExamModal = ({
  isOpen,
  onClose,
  selectedQuestions = [],
  metadata = {},
  onSaveComplete
}) => {
  const { user, isAdmin } = useAuth();

  // Step state: 'CONFIG' | 'SAVING' | 'SUMMARY'
  const [step, setStep] = useState('CONFIG');

  // Exam Selection State
  const [draftExams, setDraftExams] = useState([]);
  const [loadingExams, setLoadingExams] = useState(false);
  const [loadExamsError, setLoadExamsError] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');

  // Target Exam Existing Questions State
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingQuestions, setExistingQuestions] = useState([]);
  const [existingError, setExistingError] = useState('');

  // Sequential Progress & Per-Item States
  // items: [{ question, status: 'PENDING' | 'SAVING' | 'SAVED' | 'FAILED', error, persistedId, questionNumber }]
  const [itemProgress, setItemProgress] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSummary, setSaveSummary] = useState(null);

  // Cancellation ref
  const abortControllerRef = useRef(null);

  // Load eligible DRAFT exams whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setStep('CONFIG');
      setSaveSummary(null);
      setItemProgress([]);
      loadEligibleExams();
    }
  }, [isOpen]);

  const loadEligibleExams = async () => {
    try {
      setLoadingExams(true);
      setLoadExamsError('');
      const exams = await examService.getDraftExams(user?.id, isAdmin);
      setDraftExams(exams);
      if (exams.length > 0) {
        setSelectedExamId(String(exams[0].id));
      } else {
        setSelectedExamId('');
      }
    } catch (err) {
      setLoadExamsError(err.message || 'Failed to retrieve eligible draft exams.');
    } finally {
      setLoadingExams(false);
    }
  };

  // Whenever selectedExamId changes, load existing questions to determine starting question number and marks
  useEffect(() => {
    if (selectedExamId) {
      loadExistingQuestions(Number(selectedExamId));
    } else {
      setExistingQuestions([]);
    }
  }, [selectedExamId]);

  const loadExistingQuestions = async (examId) => {
    try {
      setLoadingExisting(true);
      setExistingError('');
      const qs = await examService.getExamQuestions(examId);
      setExistingQuestions(Array.isArray(qs) ? qs : []);
    } catch (err) {
      setExistingError(err.message || 'Could not fetch existing exam questions.');
      setExistingQuestions([]);
    } finally {
      setLoadingExisting(false);
    }
  };

  // Find currently selected exam object
  const selectedExam = useMemo(() => {
    return draftExams.find((e) => String(e.id) === String(selectedExamId)) || null;
  }, [draftExams, selectedExamId]);

  // Questions to be saved (exclude already persisted items)
  const incomingQuestions = useMemo(() => {
    return selectedQuestions.filter((q) => !q.isPersisted);
  }, [selectedQuestions]);

  const alreadyPersistedCount = selectedQuestions.length - incomingQuestions.length;

  // Pre-validate all incoming questions
  const preValidationErrors = useMemo(() => {
    const errors = [];
    incomingQuestions.forEach((q, idx) => {
      const v = validateQuestionForPersistence(q);
      if (!v.isValid) {
        errors.push({
          index: idx,
          questionNumber: q.questionNumber || idx + 1,
          questionText: q.questionText || 'Untitled Question',
          error: v.error
        });
      }
    });
    return errors;
  }, [incomingQuestions]);

  // Derived Marks and Counts
  const configuredTotalMarks = Number(selectedExam?.totalMarks || 0);
  const existingCount = existingQuestions.length;
  const existingMarksSum = existingQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const incomingMarksSum = incomingQuestions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const resultingTotalMarks = existingMarksSum + incomingMarksSum;
  const nextStartingNumber = calculateNextQuestionNumber(existingQuestions);
  const marksMatch = selectedExam ? resultingTotalMarks === configuredTotalMarks : false;

  // Initialize progress items when starting save
  const startSequentialSave = async (questionsToSave) => {
    if (!selectedExamId || questionsToSave.length === 0) return;

    setStep('SAVING');
    setIsSaving(true);
    abortControllerRef.current = new AbortController();

    // Initialize progress items
    const initialItems = questionsToSave.map((q, idx) => ({
      question: q,
      status: 'PENDING',
      error: null,
      persistedId: null,
      questionNumber: nextStartingNumber + idx
    }));
    setItemProgress(initialItems);

    try {
      const results = await examService.saveQuestionsSequentially(
        Number(selectedExamId),
        questionsToSave,
        (idx, status, data) => {
          setItemProgress((prev) => {
            const next = [...prev];
            if (next[idx]) {
              next[idx] = {
                ...next[idx],
                status,
                error: data?.error || null,
                persistedId: data?.persistedId || null,
                questionNumber: data?.questionNumber || next[idx].questionNumber
              };
            }
            return next;
          });
        },
        abortControllerRef.current.signal
      );

      setSaveSummary(results);
      setStep('SUMMARY');

      // Notify parent component to update studio questions
      if (onSaveComplete) {
        onSaveComplete(results);
      }
    } catch (err) {
      setStep('SUMMARY');
      setSaveSummary({
        successful: [],
        failed: questionsToSave.map((q) => ({ question: q, error: err.message })),
        allSaved: false,
        fatalError: err.message
      });
    } finally {
      setIsSaving(false);
      abortControllerRef.current = null;
      // Reload existing questions to keep state fresh
      loadExistingQuestions(Number(selectedExamId));
    }
  };

  const handleRetryFailed = () => {
    if (!saveSummary || !saveSummary.failed || saveSummary.failed.length === 0) return;
    const failedQuestions = saveSummary.failed.map((f) => f.question);
    startSequentialSave(failedQuestions);
  };

  const handleCancelSave = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const completedCount = itemProgress.filter(
    (i) => i.status === 'SAVED' || i.status === 'FAILED'
  ).length;
  const progressPercent =
    itemProgress.length > 0 ? Math.round((completedCount / itemProgress.length) * 100) : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving ? () => {} : onClose}
      title={
        step === 'SAVING'
          ? 'Saving Questions to Draft Exam...'
          : step === 'SUMMARY'
          ? 'Persistence Results Summary'
          : 'Save Approved Questions to Exam'
      }
      maxWidth="720px"
      footer={
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', width: '100%' }}>
          {step === 'CONFIG' && (
            <>
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Save}
                disabled={
                  loadingExams ||
                  loadingExisting ||
                  !selectedExamId ||
                  incomingQuestions.length === 0 ||
                  preValidationErrors.length > 0
                }
                onClick={() => startSequentialSave(incomingQuestions)}
              >
                Confirm & Save {incomingQuestions.length} Questions
              </Button>
            </>
          )}

          {step === 'SAVING' && (
            <Button variant="danger" size="sm" onClick={handleCancelSave}>
              Cancel Save
            </Button>
          )}

          {step === 'SUMMARY' && (
            <>
              {saveSummary?.failed && saveSummary.failed.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={RotateCcw}
                  onClick={handleRetryFailed}
                >
                  Retry Failed ({saveSummary.failed.length})
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={onClose}>
                Done (Return to Studio)
              </Button>
            </>
          )}
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {/* ================= STEP 1: CONFIGURATION & EXAM SELECTION ================= */}
        {step === 'CONFIG' && (
          <>
            {/* Database Entity Schema Notice */}
            <div
              style={{
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e40af',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem',
                fontSize: '0.8125rem',
                lineHeight: 1.45
              }}
            >
              <Info size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong>Database Schema Notice:</strong> The current Exam Service Question entity stores
                question text, options A–D, correct answer key, and marks. While explanation, difficulty,
                and subtopic are preserved in your AI Studio session and downloadable JSON export,
                they are not persisted to the database.
              </div>
            </div>

            {/* Target Exam Selection Box */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ fontWeight: 600, fontSize: '0.875rem' }}>
                Select Target DRAFT Exam <span style={{ color: 'var(--danger)' }}>*</span>
              </label>

              {loadingExams ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  <Loader2 size={16} className="spin" /> Loading eligible draft exams...
                </div>
              ) : loadExamsError ? (
                <div style={{ padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--danger-subtle)', color: 'var(--danger)', fontSize: '0.8125rem' }}>
                  <AlertCircle size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  {loadExamsError}
                </div>
              ) : draftExams.length === 0 ? (
                <div
                  style={{
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px dashed var(--border)',
                    backgroundColor: 'var(--surface-muted)',
                    textAlign: 'center'
                  }}
                >
                  <AlertTriangle size={24} style={{ margin: '0 auto 0.5rem', color: 'var(--warning)' }} />
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                    No Eligible DRAFT Exams Found
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', margin: '0.25rem 0 0' }}>
                    {isAdmin
                      ? 'No exams in DRAFT status currently exist in the system.'
                      : 'You do not own any exams currently in DRAFT status. Create a draft exam first to persist questions.'}
                  </p>
                </div>
              ) : (
                <select
                  className="form-select"
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  style={{ width: '100%', fontSize: '0.875rem', padding: '0.5rem 0.75rem' }}
                >
                  {draftExams.map((exam) => (
                    <option key={exam.id} value={exam.id}>
                      #{exam.id} — {exam.title} ({exam.durationMinutes} mins, Configured: {exam.totalMarks} marks)
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Already Persisted Notice */}
            {alreadyPersistedCount > 0 && (
              <div
                style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--surface-muted)',
                  border: '1px solid var(--border)',
                  fontSize: '0.8rem',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                <CheckCircle2 size={14} style={{ color: 'var(--success)' }} />
                <span>
                  <strong>{alreadyPersistedCount}</strong> of {selectedQuestions.length} selected questions have already been saved to the database and will not be re-submitted.
                </span>
              </div>
            )}

            {/* Pre-validation Errors Callout */}
            {preValidationErrors.length > 0 && (
              <div
                style={{
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--danger-subtle)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--danger)',
                  fontSize: '0.8125rem'
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertCircle size={15} /> Validation Issues Detected:
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                  {preValidationErrors.map((err, i) => (
                    <li key={i}>
                      Question #{err.questionNumber}: {err.error}
                    </li>
                  ))}
                </ul>
                <div style={{ marginTop: '0.4rem', fontSize: '0.75rem' }}>
                  Please close this modal and resolve these issues in the Question Editing Studio before saving.
                </div>
              </div>
            )}

            {/* Exam Metrics Comparison Grid */}
            {selectedExam && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '0.75rem',
                  padding: '0.875rem',
                  backgroundColor: 'var(--surface-muted)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Exam Status</div>
                  <Badge variant="primary">{selectedExam.status}</Badge>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Configured Total</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {configuredTotalMarks} Marks
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Existing Questions</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {loadingExisting ? '...' : `${existingCount} (${existingMarksSum} M)`}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Incoming Questions</div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary)' }}>
                    +{incomingQuestions.length} (+{incomingMarksSum} M)
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Resulting Total</div>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      color: marksMatch ? 'var(--success)' : 'var(--warning)'
                    }}
                  >
                    {resultingTotalMarks} Marks
                  </div>
                </div>
              </div>
            )}

            {/* Sequential Numbering & Marks Match Callouts */}
            {selectedExam && !loadingExisting && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {/* Numbering Preview */}
                <div
                  style={{
                    fontSize: '0.8125rem',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.5rem 0.75rem'
                  }}
                >
                  Sequential Question Numbering: Assigned numbers will be{' '}
                  <strong>
                    #{nextStartingNumber}
                    {incomingQuestions.length > 1
                      ? ` through #${nextStartingNumber + incomingQuestions.length - 1}`
                      : ''}
                  </strong>{' '}
                  (continuing from existing {existingCount} question{existingCount === 1 ? '' : 's'}).
                </div>

                {/* Marks Match Warning */}
                {!marksMatch ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.5rem',
                      padding: '0.625rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--warning-subtle)',
                      color: 'var(--warning)',
                      fontSize: '0.8125rem',
                      lineHeight: 1.4
                    }}
                  >
                    <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>
                      <strong>Total Marks Mismatch:</strong> Resulting question sum (
                      {resultingTotalMarks} marks) does not match the exam's configured total (
                      {configuredTotalMarks} marks). You will be able to persist these questions now, but the
                      Exam Service requires total marks to match exactly before this exam can be published.
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.5rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      backgroundColor: 'var(--success-subtle)',
                      color: 'var(--success)',
                      fontSize: '0.8125rem'
                    }}
                  >
                    <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
                    <span>
                      Resulting question sum ({resultingTotalMarks} marks) perfectly matches the exam's configured total.
                    </span>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ================= STEP 2: IN-PROGRESS SEQUENTIAL PERSISTENCE ================= */}
        {step === 'SAVING' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem', fontSize: '0.85rem', fontWeight: 600 }}>
                <span>Persisting Questions to Exam #{selectedExamId}...</span>
                <span>{progressPercent}% Complete</span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: '8px',
                  backgroundColor: 'var(--border)',
                  borderRadius: 'var(--radius-full)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    width: `${progressPercent}%`,
                    height: '100%',
                    backgroundColor: 'var(--primary)',
                    transition: 'width 0.25s ease'
                  }}
                />
              </div>
            </div>

            {/* Sequential Item List */}
            <div
              style={{
                maxHeight: '320px',
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                paddingRight: '0.25rem'
              }}
            >
              {itemProgress.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '0.625rem 0.85rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--surface)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.8125rem' }}>
                    <strong style={{ marginRight: '0.4rem' }}>
                      #{item.questionNumber}:
                    </strong>
                    {item.question.questionText}
                  </div>

                  <div style={{ flexShrink: 0 }}>
                    {item.status === 'PENDING' && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        <Clock size={13} /> Queued
                      </span>
                    )}

                    {item.status === 'SAVING' && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 600 }}>
                        <Loader2 size={13} className="spin" /> Saving...
                      </span>
                    )}

                    {item.status === 'SAVED' && (
                      <Badge variant="success" size="sm" icon={CheckCircle2}>
                        Saved (ID #{item.persistedId})
                      </Badge>
                    )}

                    {item.status === 'FAILED' && (
                      <Badge variant="danger" size="sm" icon={AlertCircle}>
                        Failed
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= STEP 3: PERSISTENCE RESULTS SUMMARY ================= */}
        {step === 'SUMMARY' && saveSummary && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Overall Status Banner */}
            {saveSummary.allSaved ? (
              <div
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--success-subtle)',
                  border: '1px solid var(--success-border)',
                  color: 'var(--success)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <CheckCircle2 size={24} style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                    All {saveSummary.successful.length} Questions Saved Successfully!
                  </div>
                  <div style={{ fontSize: '0.8125rem', marginTop: '0.15rem' }}>
                    Questions are persisted to DRAFT Exam #{selectedExamId} ({selectedExam?.title}). The exam remains in DRAFT status.
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--warning-subtle)',
                  border: '1px solid var(--warning-border)',
                  color: 'var(--warning)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem'
                }}
              >
                <AlertTriangle size={24} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                    Partial Persistence: {saveSummary.successful.length} of {itemProgress.length} Saved
                  </div>
                  <div style={{ fontSize: '0.8125rem', marginTop: '0.2rem' }}>
                    {saveSummary.failed.length} question{saveSummary.failed.length === 1 ? '' : 's'} failed to save.
                    Successfully persisted questions are locked in your studio. You can review the failures below and click <strong>Retry Failed</strong> to attempt saving them again.
                  </div>
                </div>
              </div>
            )}

            {/* List of Failed Questions if Any */}
            {saveSummary.failed && saveSummary.failed.length > 0 && (
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.8125rem', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
                  Failed Question Details:
                </div>
                <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {saveSummary.failed.map((f, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '0.625rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--surface)',
                        border: '1px solid var(--danger-border)',
                        fontSize: '0.8125rem'
                      }}
                    >
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                        {f.question.questionText}
                      </div>
                      <div style={{ color: 'var(--danger)', fontSize: '0.75rem' }}>
                        <strong>Error:</strong> {f.error}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
