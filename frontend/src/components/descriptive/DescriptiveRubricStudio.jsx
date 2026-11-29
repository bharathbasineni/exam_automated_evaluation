import React, { useState, useEffect } from 'react';
import { examService } from '../../services/examService';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Badge } from '../common/Badge';
import { Modal } from '../common/Modal';
import {
  PlusCircle,
  Trash2,
  Edit,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Lock,
  ChevronDown,
  ChevronUp,
  FileText,
  ListOrdered,
  Plus,
  Scale
} from 'lucide-react';

export const DescriptiveRubricStudio = ({
  exams = [],
  selectedExamId,
  onSelectExam,
  onExamUpdated
}) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  // Form State
  const [form, setForm] = useState({
    questionNumber: 1,
    questionText: '',
    maxMarks: 10,
    modelAnswer: '',
    rubricCriteria: []
  });

  const [expandedAnswers, setExpandedAnswers] = useState({});

  const descriptiveExams = exams.filter(
    (e) => e.examType === 'DESCRIPTIVE' || e.examType === 'HYBRID'
  );

  const currentExam = exams.find((e) => String(e.id) === String(selectedExamId));
  const isDraft = currentExam?.status === 'DRAFT';

  const clearNotification = () => {
    setTimeout(() => {
      setNotification({ type: '', message: '' });
    }, 5000);
  };

  const loadQuestions = async (examId) => {
    if (!examId || examId === 'ALL') {
      setQuestions([]);
      return;
    }
    setLoading(true);
    try {
      const data = await examService.getDescriptiveQuestions(examId, false);
      setQuestions(Array.isArray(data) ? data : []);
    } catch (err) {
      setNotification({
        type: 'danger',
        message: 'Failed to load descriptive questions: ' + (err.message || 'Network error')
      });
      clearNotification();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedExamId && selectedExamId !== 'ALL') {
      loadQuestions(selectedExamId);
    } else if (descriptiveExams.length > 0 && !selectedExamId) {
      onSelectExam?.(descriptiveExams[0].id);
    }
  }, [selectedExamId, exams]);

  const toggleAnswerExpand = (qId) => {
    setExpandedAnswers((prev) => ({
      ...prev,
      [qId]: !prev[qId]
    }));
  };

  // Calculate next question number
  const getNextNumber = () => {
    if (questions.length === 0) return 1;
    const maxNum = Math.max(...questions.map((q) => Number(q.questionNumber || 0)));
    return maxNum + 1;
  };

  // Open Add Question Modal
  const handleOpenAdd = () => {
    if (!currentExam) {
      alert('Please select a descriptive exam first.');
      return;
    }
    if (!isDraft) {
      alert(`Cannot add questions. Exam is in ${currentExam.status} mode.`);
      return;
    }

    setEditingQuestion(null);
    setModalError('');
    setForm({
      questionNumber: getNextNumber(),
      questionText: '',
      maxMarks: 10,
      modelAnswer: '',
      rubricCriteria: [
        {
          criterionName: 'Core Concept & Solution Accuracy',
          allocatedPoints: 5,
          description: 'Accurate problem formulation and correct final derivation/answer',
          deductionRules: '-1 per conceptual or calculation error',
          displayOrder: 1
        },
        {
          criterionName: 'Methodology & Step-by-Step Logic',
          allocatedPoints: 5,
          description: 'Clear algorithmic steps or structured proof',
          deductionRules: '-2 if major logical leap without explanation',
          displayOrder: 2
        }
      ]
    });
    setIsModalOpen(true);
  };

  // Open Edit Question Modal
  const handleOpenEdit = (q) => {
    if (!isDraft) {
      alert(`Cannot edit questions. Exam is in ${currentExam.status} mode.`);
      return;
    }
    setEditingQuestion(q);
    setModalError('');
    setForm({
      questionNumber: q.questionNumber,
      questionText: q.questionText,
      maxMarks: q.maxMarks,
      modelAnswer: q.modelAnswer || '',
      rubricCriteria: Array.isArray(q.rubricCriteria)
        ? q.rubricCriteria.map((c, idx) => ({
            id: c.id,
            criterionName: c.criterionName || '',
            allocatedPoints: c.allocatedPoints || 1,
            description: c.description || '',
            deductionRules: c.deductionRules || '',
            displayOrder: c.displayOrder || idx + 1
          }))
        : []
    });
    setIsModalOpen(true);
  };

  // Add / Remove Rubric Criterion in form
  const handleAddCriterion = () => {
    setForm((prev) => ({
      ...prev,
      rubricCriteria: [
        ...prev.rubricCriteria,
        {
          criterionName: '',
          allocatedPoints: 2,
          description: '',
          deductionRules: '',
          displayOrder: prev.rubricCriteria.length + 1
        }
      ]
    }));
  };

  const handleRemoveCriterion = (index) => {
    setForm((prev) => ({
      ...prev,
      rubricCriteria: prev.rubricCriteria.filter((_, i) => i !== index)
    }));
  };

  const handleCriterionChange = (index, field, value) => {
    setForm((prev) => {
      const updated = [...prev.rubricCriteria];
      updated[index] = {
        ...updated[index],
        [field]: field === 'allocatedPoints' ? Number(value) : value
      };
      return { ...prev, rubricCriteria: updated };
    });
  };

  // Calculate rubric criteria sum in form
  const rubricSum = form.rubricCriteria.reduce(
    (sum, c) => sum + (Number(c.allocatedPoints) || 0),
    0
  );

  // Submit Modal
  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!form.questionText.trim()) {
      setModalError('Question text is required.');
      return;
    }

    const marks = Number(form.maxMarks);
    if (!marks || marks < 0.5) {
      setModalError('Max marks must be at least 0.5.');
      return;
    }

    if (rubricSum > marks) {
      setModalError(
        `Sum of rubric criteria points (${rubricSum.toFixed(1)}) cannot exceed question max marks (${marks}).`
      );
      return;
    }

    for (let i = 0; i < form.rubricCriteria.length; i++) {
      const c = form.rubricCriteria[i];
      if (!c.criterionName.trim()) {
        setModalError(`Criterion #${i + 1} name is required.`);
        return;
      }
      if (!c.allocatedPoints || c.allocatedPoints <= 0) {
        setModalError(`Criterion #${i + 1} points must be greater than 0.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        questionNumber: Number(form.questionNumber),
        questionText: form.questionText.trim(),
        maxMarks: marks,
        modelAnswer: form.modelAnswer.trim() || null,
        rubricCriteria: form.rubricCriteria.map((c, idx) => ({
          criterionName: c.criterionName.trim(),
          allocatedPoints: Number(c.allocatedPoints),
          description: c.description ? c.description.trim() : null,
          deductionRules: c.deductionRules ? c.deductionRules.trim() : null,
          displayOrder: idx + 1
        }))
      };

      if (editingQuestion) {
        await examService.updateDescriptiveQuestion(currentExam.id, editingQuestion.id, payload);
        setNotification({
          type: 'success',
          message: `Descriptive Question #${payload.questionNumber} updated successfully.`
        });
      } else {
        await examService.createDescriptiveQuestion(currentExam.id, payload);
        setNotification({
          type: 'success',
          message: `Descriptive Question #${payload.questionNumber} added with ${payload.rubricCriteria.length} rubric criteria.`
        });
      }

      setIsModalOpen(false);
      clearNotification();
      await loadQuestions(currentExam.id);
      onExamUpdated?.();
    } catch (err) {
      setModalError(err.message || 'Failed to save question.');
    } finally {
      setSaving(false);
    }
  };

  // Delete Question
  const handleDeleteQuestion = async (q) => {
    if (!isDraft) {
      alert(`Cannot delete questions. Exam is in ${currentExam.status} mode.`);
      return;
    }
    if (
      !window.confirm(
        `Are you sure you want to delete Descriptive Question #${q.questionNumber}? All associated rubric criteria will also be deleted.`
      )
    ) {
      return;
    }

    try {
      await examService.deleteDescriptiveQuestion(currentExam.id, q.id);
      setNotification({
        type: 'success',
        message: `Descriptive Question #${q.questionNumber} deleted successfully.`
      });
      clearNotification();
      await loadQuestions(currentExam.id);
      onExamUpdated?.();
    } catch (err) {
      alert('Error deleting question: ' + (err.message || 'Network error'));
    }
  };

  // Calculate total marks across questions
  const totalAllocatedMarks = questions.reduce(
    (sum, q) => sum + (Number(q.maxMarks) || 0),
    0
  );
  const examTargetMarks = currentExam?.totalMarks || 0;
  const marksMatch = Math.abs(totalAllocatedMarks - examTargetMarks) < 0.001;

  return (
    <div>
      {/* Top Notification */}
      {notification.message && (
        <div
          style={{
            padding: '0.875rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            backgroundColor: notification.type === 'success' ? '#ecfdf5' : '#fee2e2',
            color: notification.type === 'success' ? '#065f46' : '#991b1b',
            border: `1px solid ${notification.type === 'success' ? '#a7f3d0' : '#fecaca'}`
          }}
        >
          {notification.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{notification.message}</span>
        </div>
      )}

      {/* Control bar: Exam select + Add question */}
      <div
        className="card"
        style={{
          padding: '1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: '320px' }}>
          <BookOpen size={20} style={{ color: 'var(--primary)', flexShrink: 0 }} />
          <select
            value={selectedExamId || ''}
            onChange={(e) => onSelectExam?.(e.target.value)}
            className="form-select"
            style={{ width: '100%' }}
          >
            {descriptiveExams.length === 0 && (
              <option value="">No Descriptive Examinations found</option>
            )}
            {descriptiveExams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title} [{ex.status}] — Target: {ex.totalMarks} marks
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button
            variant="primary"
            icon={PlusCircle}
            onClick={handleOpenAdd}
            disabled={!currentExam || !isDraft}
            title={!isDraft ? 'Questions can only be added to DRAFT exams' : ''}
          >
            Add Descriptive Question
          </Button>
        </div>
      </div>

      {/* Exam Status & Marks Summary Card */}
      {currentExam && (
        <div
          className="card"
          style={{
            padding: '1.25rem 1.5rem',
            marginBottom: '1.5rem',
            backgroundColor: 'var(--surface)',
            borderLeft: `4px solid ${marksMatch ? 'var(--success, #10b981)' : '#f59e0b'}`
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  {currentExam.title}
                </h3>
                <Badge variant={currentExam.status === 'PUBLISHED' ? 'success' : currentExam.status === 'DRAFT' ? 'warning' : 'secondary'}>
                  {currentExam.status}
                </Badge>
                <Badge variant="primary">
                  {currentExam.examType}
                </Badge>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {currentExam.description || 'Descriptive assessment with AI multimodal answer sheet grading.'}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Questions
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  {questions.length}
                </div>
              </div>

              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                  Configured / Target Marks
                </div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: marksMatch ? 'var(--success, #10b981)' : '#f59e0b' }}>
                  {totalAllocatedMarks.toFixed(1)} / {examTargetMarks}
                </div>
              </div>

              <div>
                {marksMatch && questions.length > 0 ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#065f46',
                      backgroundColor: '#ecfdf5',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '9999px',
                      border: '1px solid #a7f3d0'
                    }}
                  >
                    <CheckCircle2 size={14} /> Ready to Publish
                  </span>
                ) : (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#92400e',
                      backgroundColor: '#fef3c7',
                      padding: '0.35rem 0.75rem',
                      borderRadius: '9999px',
                      border: '1px solid #fde68a'
                    }}
                  >
                    <AlertCircle size={14} /> {(examTargetMarks - totalAllocatedMarks).toFixed(1)} Marks Needed
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Questions List */}
      {loading ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          Loading descriptive questions and rubrics...
        </div>
      ) : descriptiveExams.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <FileText size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            No Descriptive Examinations Available
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            To create descriptive assessments evaluated by AI against structured rubrics, create an examination with format <strong>Descriptive & Handwritten Booklet</strong>.
          </p>
        </div>
      ) : questions.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <FileText size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
            No Descriptive Questions Configured
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
            Add theory questions, reference answers, and detailed grading rubrics so the AI multimodal evaluator can score handwritten student booklets.
          </p>
          <Button variant="primary" icon={PlusCircle} onClick={handleOpenAdd} disabled={!isDraft}>
            Add First Descriptive Question
          </Button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {questions.map((q) => {
            const criteria = Array.isArray(q.rubricCriteria) ? q.rubricCriteria : [];
            const criteriaSum = criteria.reduce((s, c) => s + (Number(c.allocatedPoints) || 0), 0);
            const isExpanded = !!expandedAnswers[q.id];

            return (
              <div
                key={q.id}
                className="card"
                style={{
                  padding: '1.5rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)'
                }}
              >
                {/* Header */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    marginBottom: '1rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span
                      style={{
                        backgroundColor: 'var(--primary-subtle)',
                        color: 'var(--primary)',
                        padding: '0.2rem 0.6rem',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 700,
                        fontSize: '0.85rem'
                      }}
                    >
                      Question #{q.questionNumber}
                    </span>
                    <span
                      style={{
                        backgroundColor: 'var(--surface-muted)',
                        color: 'var(--text-main)',
                        padding: '0.2rem 0.6rem',
                        borderRadius: 'var(--radius-sm)',
                        fontWeight: 600,
                        fontSize: '0.85rem'
                      }}
                    >
                      {Number(q.maxMarks).toFixed(1)} Marks
                    </span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      • {criteria.length} Rubric {criteria.length === 1 ? 'Criterion' : 'Criteria'} ({criteriaSum.toFixed(1)} pts)
                    </span>
                  </div>

                  {isDraft && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleOpenEdit(q)}
                        className="btn btn-ghost btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                      >
                        <Edit size={14} /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteQuestion(q)}
                        className="btn btn-ghost btn-sm"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          color: 'var(--danger)'
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Question Prompt */}
                <div style={{ marginBottom: '1.25rem' }}>
                  <p
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      color: 'var(--text-main)',
                      lineHeight: 1.5,
                      margin: 0,
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {q.questionText}
                  </p>
                </div>

                {/* Model Answer Toggle */}
                {q.modelAnswer && (
                  <div
                    style={{
                      backgroundColor: 'rgba(79, 70, 229, 0.04)',
                      border: '1px solid rgba(79, 70, 229, 0.15)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.75rem 1rem',
                      marginBottom: '1.25rem'
                    }}
                  >
                    <div
                      onClick={() => toggleAnswerExpand(q.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer'
                      }}
                    >
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--primary)' }}>
                        Model Reference Answer (Ground Truth for AI)
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '0.1rem 0.4rem', height: 'auto', fontSize: '0.75rem' }}
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          fontSize: '0.875rem',
                          color: 'var(--text-main)',
                          whiteSpace: 'pre-wrap',
                          lineHeight: 1.5
                        }}
                      >
                        {q.modelAnswer}
                      </div>
                    )}
                  </div>
                )}

                {/* Rubric Criteria Table / Cards */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                    <Scale size={14} style={{ color: 'var(--primary)' }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                      Grading Rubric Criteria
                    </span>
                  </div>

                  {criteria.length === 0 ? (
                    <div
                      style={{
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)',
                        fontStyle: 'italic',
                        padding: '0.5rem',
                        backgroundColor: 'var(--surface-muted)',
                        borderRadius: 'var(--radius-sm)'
                      }}
                    >
                      No explicit rubric criteria added. The multimodal evaluator will score using the model answer directly.
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                        gap: '0.75rem'
                      }}
                    >
                      {criteria.map((c, idx) => (
                        <div
                          key={c.id || idx}
                          style={{
                            backgroundColor: 'var(--surface-muted)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '0.75rem'
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              marginBottom: '0.3rem'
                            }}
                          >
                            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-main)' }}>
                              {c.criterionName}
                            </span>
                            <span
                              style={{
                                fontSize: '0.75rem',
                                fontWeight: 800,
                                color: 'var(--primary)',
                                backgroundColor: 'var(--primary-subtle)',
                                padding: '0.1rem 0.4rem',
                                borderRadius: '9999px',
                                flexShrink: 0
                              }}
                            >
                              {Number(c.allocatedPoints).toFixed(1)} pts
                            </span>
                          </div>

                          {c.description && (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 0.3rem 0', lineHeight: 1.35 }}>
                              {c.description}
                            </p>
                          )}

                          {c.deductionRules && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--danger)', fontWeight: 500 }}>
                              Penalty: {c.deductionRules}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingQuestion ? `Edit Descriptive Question #${form.questionNumber}` : 'Add Descriptive Question & Rubric'}
        size="lg"
      >
        <form onSubmit={handleSaveQuestion}>
          {modalError && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: 'var(--danger)',
                backgroundColor: 'var(--danger-light)',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1rem',
                fontSize: '0.875rem'
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{modalError}</span>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '0.75rem' }}>
            <Input
              label="Question Number"
              type="number"
              min="1"
              value={form.questionNumber}
              onChange={(e) => setForm({ ...form, questionNumber: Number(e.target.value) })}
              required
            />
            <Input
              label="Max Marks"
              type="number"
              step="0.5"
              min="0.5"
              value={form.maxMarks}
              onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })}
              required
            />
          </div>

          <Input
            label="Question Prompt"
            as="textarea"
            rows={3}
            placeholder="State the descriptive problem, derivation requirement, or algorithm question..."
            value={form.questionText}
            onChange={(e) => setForm({ ...form, questionText: e.target.value })}
            required
            maxLength={5000}
          />

          <Input
            label="Reference / Model Solution (Ground Truth for Multimodal AI)"
            as="textarea"
            rows={4}
            placeholder="Provide complete correct answer, formulas, diagrams description, or bulleted proof points..."
            value={form.modelAnswer}
            onChange={(e) => setForm({ ...form, modelAnswer: e.target.value })}
            maxLength={5000}
            helperText="The AI multimodal evaluator compares student handwritten sheets against this reference answer."
          />

          {/* Rubric Criteria Builder */}
          <div style={{ marginTop: '1.25rem', marginBottom: '1.25rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.75rem'
              }}
            >
              <div>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Grading Rubric Criteria
                </span>
                <span
                  style={{
                    marginLeft: '0.5rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: rubricSum > form.maxMarks ? 'var(--danger)' : 'var(--text-muted)'
                  }}
                >
                  (Total Rubric Points: {rubricSum.toFixed(1)} / {form.maxMarks})
                </span>
              </div>
              <Button type="button" variant="outline" size="sm" icon={Plus} onClick={handleAddCriterion}>
                Add Criterion
              </Button>
            </div>

            {form.rubricCriteria.length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                No criteria added. Click "+ Add Criterion" to specify step-by-step scoring breakdown.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {form.rubricCriteria.map((c, index) => (
                  <div
                    key={index}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.75rem',
                      backgroundColor: 'var(--surface-muted)'
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '0.75rem', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <input
                        type="text"
                        placeholder="Criterion name (e.g., Mathematical Derivation)"
                        value={c.criterionName}
                        onChange={(e) => handleCriterionChange(index, 'criterionName', e.target.value)}
                        className="form-input"
                        style={{ marginBottom: 0 }}
                        required
                      />
                      <input
                        type="number"
                        step="0.5"
                        min="0.1"
                        placeholder="Points"
                        value={c.allocatedPoints}
                        onChange={(e) => handleCriterionChange(index, 'allocatedPoints', e.target.value)}
                        className="form-input"
                        style={{ marginBottom: 0 }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCriterion(index)}
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        title="Remove criterion"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                      <input
                        type="text"
                        placeholder="Description (what to look for)"
                        value={c.description}
                        onChange={(e) => handleCriterionChange(index, 'description', e.target.value)}
                        className="form-input"
                        style={{ marginBottom: 0, fontSize: '0.8rem' }}
                      />
                      <input
                        type="text"
                        placeholder="Deduction rules (e.g., -1 if formula missing)"
                        value={c.deductionRules}
                        onChange={(e) => handleCriterionChange(index, 'deductionRules', e.target.value)}
                        className="form-input"
                        style={{ marginBottom: 0, fontSize: '0.8rem' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving} disabled={saving}>
              {editingQuestion ? 'Update Question' : 'Save Question'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
