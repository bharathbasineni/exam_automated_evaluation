import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { examService } from '../../services/examService';
import { DescriptiveRubricStudio } from '../../components/descriptive/DescriptiveRubricStudio';
import {
  PlusCircle,
  Trash2,
  Edit,
  HelpCircle,
  Check,
  BookOpen,
  Search,
  AlertCircle,
  CheckCircle2,
  Lock,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export const QuestionBank = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [questions, setQuestions] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedExamId, setSelectedExamId] = useState('ALL');
  const [activeTab, setActiveTab] = useState('MCQ');
  const [searchQuery, setSearchQuery] = useState('');
  const [topNotification, setTopNotification] = useState({ type: '', message: '' });

  const handleExamSelect = (examId) => {
    setSelectedExamId(examId);
    if (examId && examId !== 'ALL') {
      const ex = exams.find((e) => String(e.id) === String(examId));
      if (ex && (ex.examType === 'DESCRIPTIVE' || ex.examType === 'HYBRID')) {
        setActiveTab('DESCRIPTIVE');
      } else if (ex && ex.examType === 'MCQ') {
        setActiveTab('MCQ');
      }
    }
  };

  // Modal State for Add/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState('');

  const [modalForm, setModalForm] = useState({
    examId: '',
    questionNumber: 1,
    questionText: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctOption: 'A',
    marks: 5,
    explanation: ''
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [qs, ex] = await Promise.all([
        examService.getAllQuestions(),
        examService.getAllExams(false)
      ]);
      setQuestions(Array.isArray(qs) ? qs : []);
      setExams(Array.isArray(ex) ? ex : []);
    } catch (err) {
      console.error('Failed to load questions and exams', err);
      setTopNotification({
        type: 'danger',
        message: 'Failed to load question repository: ' + (err.message || 'Network error')
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const clearNotification = () => {
    setTimeout(() => {
      setTopNotification({ type: '', message: '' });
    }, 5000);
  };

  // Compute next available question number for an exam
  const getNextQuestionNumber = (targetExamId) => {
    const examQuestions = questions.filter((q) => Number(q.examId) === Number(targetExamId));
    if (examQuestions.length === 0) return 1;
    const maxNum = Math.max(...examQuestions.map((q) => Number(q.questionNumber || 0)));
    return maxNum + 1;
  };

  const handleOpenAdd = () => {
    setEditingQuestion(null);
    setModalError('');

    // Default to selected exam if not 'ALL', else first draft exam, else first exam
    const draftExams = exams.filter((e) => e.status === 'DRAFT');
    let defaultExamId = selectedExamId !== 'ALL' ? selectedExamId : (draftExams[0]?.id || exams[0]?.id);

    const nextNum = getNextQuestionNumber(defaultExamId);

    setModalForm({
      examId: String(defaultExamId || ''),
      questionNumber: nextNum,
      questionText: '',
      optA: '',
      optB: '',
      optC: '',
      optD: '',
      correctOption: 'A',
      marks: 5,
      explanation: ''
    });
    setIsModalOpen(true);
  };

  // When changing exam inside Add modal, re-calculate question number
  const handleModalExamChange = (newExamId) => {
    const nextNum = getNextQuestionNumber(newExamId);
    setModalForm((prev) => ({
      ...prev,
      examId: newExamId,
      questionNumber: nextNum
    }));
  };

  const handleOpenEdit = (q) => {
    setEditingQuestion(q);
    setModalError('');

    const targetExam = exams.find((e) => Number(e.id) === Number(q.examId));
    if (targetExam && targetExam.status !== 'DRAFT') {
      alert(`Cannot edit question. Examination "${targetExam.title}" is in ${targetExam.status} mode. Only questions in DRAFT exams can be modified.`);
      return;
    }

    const opts = Array.isArray(q.options) ? q.options : [];
    setModalForm({
      examId: String(q.examId),
      questionNumber: q.questionNumber || 1,
      questionText: q.questionText || '',
      optA: q.optionA || opts.find((o) => o.id === 'A')?.text || '',
      optB: q.optionB || opts.find((o) => o.id === 'B')?.text || '',
      optC: q.optionC || opts.find((o) => o.id === 'C')?.text || '',
      optD: q.optionD || opts.find((o) => o.id === 'D')?.text || '',
      correctOption: q.correctOption || 'A',
      marks: q.marks || 5,
      explanation: q.explanation || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!modalForm.questionText.trim()) {
      setModalError('Please provide the question prompt text.');
      return;
    }
    if (
      !modalForm.optA.trim() ||
      !modalForm.optB.trim() ||
      !modalForm.optC.trim() ||
      !modalForm.optD.trim()
    ) {
      setModalError('Please fill in descriptions for all four options (A, B, C, D).');
      return;
    }

    const targetExam = exams.find((ex) => Number(ex.id) === Number(modalForm.examId));
    if (targetExam && targetExam.status !== 'DRAFT') {
      setModalError(`Target examination is in ${targetExam.status} status. The backend requires examinations to be in DRAFT status to create or edit questions.`);
      return;
    }

    const payload = {
      examId: Number(modalForm.examId),
      questionNumber: Number(modalForm.questionNumber) || 1,
      questionText: modalForm.questionText.trim(),
      optA: modalForm.optA.trim(),
      optB: modalForm.optB.trim(),
      optC: modalForm.optC.trim(),
      optD: modalForm.optD.trim(),
      correctOption: modalForm.correctOption,
      marks: Number(modalForm.marks) || 5,
      explanation: modalForm.explanation.trim()
    };

    setSaving(true);
    try {
      if (editingQuestion) {
        await examService.updateQuestion(editingQuestion.id, payload);
        setTopNotification({
          type: 'success',
          message: `Question #${payload.questionNumber} updated successfully.`
        });
      } else {
        await examService.createQuestion(payload);
        setTopNotification({
          type: 'success',
          message: `Question #${payload.questionNumber} added to Examination #${payload.examId}.`
        });
      }
      clearNotification();
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setModalError(err.message || 'Error saving question to backend');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (q) => {
    const targetExam = exams.find((e) => Number(e.id) === Number(q.examId));
    if (targetExam && targetExam.status !== 'DRAFT') {
      alert(`Cannot delete question. Examination "${targetExam.title}" is in ${targetExam.status} mode. Only questions in DRAFT exams can be deleted.`);
      return;
    }

    if (!window.confirm(`Are you sure you want to delete Question #${q.questionNumber || q.id} from the repository?`)) {
      return;
    }

    try {
      await examService.deleteQuestion(q.id);
      setTopNotification({
        type: 'success',
        message: `Question #${q.questionNumber || q.id} deleted successfully.`
      });
      clearNotification();
      await loadData();
    } catch (err) {
      alert('Error deleting question: ' + (err.message || 'Network error'));
    }
  };

  const safeQuestions = Array.isArray(questions) ? questions : [];

  const filteredQuestions = safeQuestions.filter((q) => {
    const matchesExam = selectedExamId === 'ALL' || Number(q.examId) === Number(selectedExamId);
    if (!matchesExam) return false;

    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase().trim();
    const promptMatch = (q.questionText || '').toLowerCase().includes(term);
    const explMatch = (q.explanation || '').toLowerCase().includes(term);
    const opts = Array.isArray(q.options) ? q.options : [];
    const optMatch = opts.some((o) => (o.text || '').toLowerCase().includes(term));

    return promptMatch || explMatch || optMatch;
  });

  const selectedExamObj = exams.find((e) => String(e.id) === String(selectedExamId));
  const isSelectedExamLocked = selectedExamObj && selectedExamObj.status !== 'DRAFT';

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          {/* Header */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '2rem'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary)' }}>
                  Faculty Portal
                </span>
                <Badge variant="primary">Question Bank</Badge>
              </div>
              <h1 className="page-title">Question Bank Repository</h1>
              <p className="page-subtitle">
                Manage multiple-choice question sets, answer keys, and technical explanations
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading} title="Refresh questions">
                Refresh
              </Button>
              <Button
                variant="outline"
                icon={Sparkles}
                onClick={() => navigate(isAdmin ? '/admin/ai-generator' : '/faculty/ai-generator')}
                style={{ borderColor: 'var(--primary-border)', color: 'var(--primary)', backgroundColor: 'var(--primary-subtle)' }}
              >
                Generate with AI
              </Button>
              <Button variant="primary" icon={PlusCircle} onClick={handleOpenAdd}>
                Add New Question
              </Button>
            </div>
          </div>

          {/* Top Notification Banner */}
          {topNotification.message && (
            <div
              style={{
                padding: '0.875rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: topNotification.type === 'success' ? '#ecfdf5' : '#fee2e2',
                color: topNotification.type === 'success' ? '#065f46' : '#991b1b',
                border: `1px solid ${topNotification.type === 'success' ? '#a7f3d0' : '#fecaca'}`
              }}
            >
              {topNotification.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{topNotification.message}</span>
            </div>
          )}

          {/* Tab Switcher */}
          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
              borderBottom: '1px solid var(--border)',
              marginBottom: '1.75rem'
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('MCQ')}
              style={{
                padding: '0.65rem 1.25rem',
                fontWeight: 700,
                fontSize: '0.9rem',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: activeTab === 'MCQ' ? 'var(--primary)' : 'var(--text-muted)',
                borderBottom: `2px solid ${activeTab === 'MCQ' ? 'var(--primary)' : 'transparent'}`
              }}
            >
              Multiple Choice Questions (MCQ)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('DESCRIPTIVE')}
              style={{
                padding: '0.65rem 1.25rem',
                fontWeight: 700,
                fontSize: '0.9rem',
                border: 'none',
                background: 'none',
                cursor: 'pointer',
                color: activeTab === 'DESCRIPTIVE' ? 'var(--primary)' : 'var(--text-muted)',
                borderBottom: `2px solid ${activeTab === 'DESCRIPTIVE' ? 'var(--primary)' : 'transparent'}`,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem'
              }}
            >
              <span>Descriptive & Rubrics Studio</span>
              <span
                style={{
                  fontSize: '0.65rem',
                  backgroundColor: '#fef3c7',
                  color: '#92400e',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '9999px',
                  fontWeight: 800
                }}
              >
                AI MULTIMODAL
              </span>
            </button>
          </div>

          {activeTab === 'DESCRIPTIVE' ? (
            <DescriptiveRubricStudio
              exams={exams}
              selectedExamId={selectedExamId === 'ALL' ? (exams.find((e) => e.examType === 'DESCRIPTIVE')?.id || '') : selectedExamId}
              onSelectExam={handleExamSelect}
              onExamUpdated={loadData}
            />
          ) : (
            <>
              {/* Locked Exam Notice if specific non-draft exam selected */}
              {isSelectedExamLocked && (
                <div
                  style={{
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fef3c7',
                    borderLeft: '4px solid #f59e0b',
                    borderRadius: 'var(--radius-md)',
                    padding: '1rem',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem'
                  }}
                >
                  <Lock size={20} style={{ color: '#d97706', flexShrink: 0 }} />
                  <div>
                    <strong style={{ color: '#92400e', display: 'block', fontSize: '0.9rem' }}>
                      {selectedExamObj.title} is {selectedExamObj.status} (Locked)
                    </strong>
                    <span style={{ color: '#b45309', fontSize: '0.85rem' }}>
                      The backend evaluation engine protects examination integrity by locking questions once an examination is published or archived. Existing questions are displayed in read-only mode.
                    </span>
                  </div>
                </div>
              )}

          {/* Filter & Search Bar */}
          <div
            className="card"
            style={{
              padding: '1.25rem',
              marginBottom: '2rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', flex: 1 }}>
              {/* Exam Select Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '300px' }}>
                <BookOpen size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <select
                  value={selectedExamId}
                  onChange={(e) => handleExamSelect(e.target.value)}
                  className="form-select"
                  style={{ width: '100%' }}
                >
                  <option value="ALL">All Examinations ({safeQuestions.length} Questions)</option>
                  {exams.map((ex) => {
                    const count = safeQuestions.filter((q) => Number(q.examId) === Number(ex.id)).length;
                    return (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} [{ex.status}] — {count} questions
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Keyword Search */}
              <div style={{ position: 'relative', flex: 1, minWidth: '240px', maxWidth: '400px' }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: '0.75rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                />
                <input
                  type="text"
                  placeholder="Search questions or options..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.25rem', width: '100%', marginBottom: 0 }}
                />
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flexShrink: 0 }}>
              Showing <strong>{filteredQuestions.length}</strong> of <strong>{safeQuestions.length}</strong> questions
            </div>
          </div>

          {/* Questions List */}
          {loading ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading question repository from backend...
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <HelpCircle size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No questions found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
                {searchQuery || selectedExamId !== 'ALL'
                  ? 'No questions matched your active filter or search criteria.'
                  : 'There are currently no questions in the repository.'}
              </p>
              {searchQuery || selectedExamId !== 'ALL' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSelectedExamId('ALL');
                    setSearchQuery('');
                  }}
                >
                  Clear Filters
                </Button>
              ) : (
                <Button variant="primary" icon={PlusCircle} onClick={handleOpenAdd}>
                  Create First Question
                </Button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {filteredQuestions.map((q, idx) => {
                const assignedExam = exams.find((e) => Number(e.id) === Number(q.examId));
                const isExamDraft = assignedExam?.status === 'DRAFT';
                const optionsList = Array.isArray(q.options) ? q.options : [];

                return (
                  <div key={q.id} className="card" style={{ padding: '1.5rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        marginBottom: '0.875rem',
                        gap: '1rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            color: 'var(--text-muted)',
                            backgroundColor: 'var(--surface-muted, #f1f5f9)',
                            padding: '0.2rem 0.55rem',
                            borderRadius: 'var(--radius-sm)'
                          }}
                        >
                          Q{q.questionNumber || idx + 1}
                        </span>
                        <Badge variant="primary">{q.marks || 5} Marks</Badge>
                        <Badge variant={isExamDraft ? 'secondary' : 'success'}>
                          {assignedExam ? `${assignedExam.title} (${assignedExam.status})` : `Exam #${q.examId}`}
                        </Badge>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={isExamDraft ? Edit : Lock}
                          onClick={() => handleOpenEdit(q)}
                          disabled={!isExamDraft}
                          title={isExamDraft ? 'Edit question' : 'Question locked (Exam is not in DRAFT mode)'}
                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={Trash2}
                          onClick={() => handleDelete(q)}
                          disabled={!isExamDraft}
                          title={isExamDraft ? 'Delete question' : 'Question locked (Exam is not in DRAFT mode)'}
                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                          aria-label="Delete question"
                        />
                      </div>
                    </div>

                    <p
                      style={{
                        fontWeight: 600,
                        fontSize: '1rem',
                        lineHeight: 1.5,
                        marginBottom: '1rem',
                        color: 'var(--text-primary)'
                      }}
                    >
                      {q.questionText}
                    </p>

                    {/* Options list */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '0.625rem',
                        marginBottom: '0.875rem'
                      }}
                    >
                      {optionsList.map((opt) => {
                        const isCorrect = String(q.correctOption).toUpperCase() === String(opt.id).toUpperCase();
                        return (
                          <div
                            key={opt.id}
                            style={{
                              padding: '0.65rem 0.875rem',
                              borderRadius: 'var(--radius-sm)',
                              border: `1px solid ${isCorrect ? '#a7f3d0' : 'var(--border)'}`,
                              backgroundColor: isCorrect ? '#ecfdf5' : 'var(--surface-subtle, #f8fafc)',
                              fontSize: '0.85rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '0.5rem'
                            }}
                          >
                            <span style={{ color: isCorrect ? '#065f46' : 'var(--text-primary)' }}>
                              <strong style={{ marginRight: '0.35rem' }}>{opt.id}.</strong>
                              {opt.text}
                            </span>
                            {isCorrect && (
                              <span
                                style={{
                                  color: '#059669',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                  flexShrink: 0
                                }}
                              >
                                <Check size={14} /> Correct
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div
                        style={{
                          fontSize: '0.8125rem',
                          color: 'var(--text-secondary)',
                          backgroundColor: 'var(--surface-subtle, #f8fafc)',
                          border: '1px solid var(--border)',
                          padding: '0.625rem 0.875rem',
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        <strong style={{ color: 'var(--text-primary)' }}>Explanation:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ================= ADD / EDIT QUESTION MODAL ================= */}
          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={editingQuestion ? `Edit Question #${modalForm.questionNumber}` : 'Add New Question to Bank'}
            maxWidth="660px"
          >
            <form onSubmit={handleSave}>
              {modalError && (
                <div
                  style={{
                    backgroundColor: '#fee2e2',
                    border: '1px solid #fecaca',
                    color: '#991b1b',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1rem',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{modalError}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
                <Input
                  label="Target Examination"
                  as="select"
                  name="examId"
                  value={modalForm.examId}
                  options={exams.map((e) => ({
                    value: String(e.id),
                    label: `${e.title} (${e.status})`
                  }))}
                  disabled={!!editingQuestion}
                  onChange={(e) => handleModalExamChange(e.target.value)}
                />

                <Input
                  label="Question #"
                  type="number"
                  name="questionNumber"
                  min="1"
                  value={modalForm.questionNumber}
                  required
                  onChange={(e) => setModalForm({ ...modalForm, questionNumber: e.target.value })}
                  helperText="Unique per exam"
                />

                <Input
                  label="Marks"
                  type="number"
                  name="marks"
                  min="1"
                  max="100"
                  value={modalForm.marks}
                  required
                  onChange={(e) => setModalForm({ ...modalForm, marks: e.target.value })}
                />
              </div>

              <Input
                label="Question Text / Prompt"
                as="textarea"
                rows={3}
                placeholder="Enter technical question prompt..."
                value={modalForm.questionText}
                required
                onChange={(e) => setModalForm({ ...modalForm, questionText: e.target.value })}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', marginBottom: '1.25rem' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>
                  Multiple Choice Options <span style={{ color: 'var(--danger)' }}>*</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, width: '20px', color: 'var(--text-muted)' }}>A.</span>
                  <input
                    placeholder="Option A description"
                    value={modalForm.optA}
                    required
                    onChange={(e) => setModalForm({ ...modalForm, optA: e.target.value })}
                    className="form-input"
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, width: '20px', color: 'var(--text-muted)' }}>B.</span>
                  <input
                    placeholder="Option B description"
                    value={modalForm.optB}
                    required
                    onChange={(e) => setModalForm({ ...modalForm, optB: e.target.value })}
                    className="form-input"
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, width: '20px', color: 'var(--text-muted)' }}>C.</span>
                  <input
                    placeholder="Option C description"
                    value={modalForm.optC}
                    required
                    onChange={(e) => setModalForm({ ...modalForm, optC: e.target.value })}
                    className="form-input"
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, width: '20px', color: 'var(--text-muted)' }}>D.</span>
                  <input
                    placeholder="Option D description"
                    value={modalForm.optD}
                    required
                    onChange={(e) => setModalForm({ ...modalForm, optD: e.target.value })}
                    className="form-input"
                    style={{ flex: 1, marginBottom: 0 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                <Input
                  label="Correct Option Answer Key"
                  as="select"
                  name="correctOption"
                  value={modalForm.correctOption}
                  options={[
                    { value: 'A', label: 'Option A is the Correct Answer' },
                    { value: 'B', label: 'Option B is the Correct Answer' },
                    { value: 'C', label: 'Option C is the Correct Answer' },
                    { value: 'D', label: 'Option D is the Correct Answer' }
                  ]}
                  onChange={(e) => setModalForm({ ...modalForm, correctOption: e.target.value })}
                />
              </div>

              <Input
                label="Technical Explanation / Justification (Optional)"
                as="textarea"
                rows={2}
                placeholder="Explanatory rationale shown in evaluation review..."
                value={modalForm.explanation}
                onChange={(e) => setModalForm({ ...modalForm, explanation: e.target.value })}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <Button variant="secondary" onClick={() => setIsModalOpen(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" loading={saving}>
                  {editingQuestion ? 'Update Question' : 'Save Question to Bank'}
                </Button>
              </div>
            </form>
          </Modal>
            </>
          )}
        </main>
      </div>
    </div>
  );
};
