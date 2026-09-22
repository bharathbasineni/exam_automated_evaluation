import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { examService } from '../../services/examService';
import {
  PlusCircle,
  Trash2,
  Edit,
  HelpCircle,
  Check,
  BookOpen,
  Search
} from 'lucide-react';

export const QuestionBank = () => {
  const [questions, setQuestions] = useState([]);
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedExamId, setSelectedExamId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State for Add/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [modalForm, setModalForm] = useState({
    examId: '',
    questionText: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctOption: 'A',
    marks: 3,
    explanation: ''
  });

  const loadData = async () => {
    try {
      const [qs, ex] = await Promise.all([
        examService.getAllQuestions(),
        examService.getAllExams(false)
      ]);
      setQuestions(Array.isArray(qs) ? qs : []);
      setExams(Array.isArray(ex) ? ex : []);
      if (ex && ex.length > 0 && !modalForm.examId) {
        setModalForm((prev) => ({ ...prev, examId: ex[0].id }));
      }
    } catch (err) {
      console.error('Failed to load questions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingQuestion(null);
    const defaultExamId = (selectedExamId !== 'ALL' ? selectedExamId : exams[0]?.id) || 'exam-01';
    setModalForm({
      examId: defaultExamId,
      questionText: '',
      optA: '',
      optB: '',
      optC: '',
      optD: '',
      correctOption: 'A',
      marks: 3,
      explanation: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (q) => {
    setEditingQuestion(q);
    const opts = Array.isArray(q.options) ? q.options : [];
    setModalForm({
      examId: q.examId || (exams[0]?.id || 'exam-01'),
      questionText: q.questionText || '',
      optA: opts.find((o) => o.id === 'A')?.text || '',
      optB: opts.find((o) => o.id === 'B')?.text || '',
      optC: opts.find((o) => o.id === 'C')?.text || '',
      optD: opts.find((o) => o.id === 'D')?.text || '',
      correctOption: q.correctOption || 'A',
      marks: q.marks || 3,
      explanation: q.explanation || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!modalForm.questionText.trim()) {
      alert('Please provide the question prompt text.');
      return;
    }
    if (
      !modalForm.optA.trim() ||
      !modalForm.optB.trim() ||
      !modalForm.optC.trim() ||
      !modalForm.optD.trim()
    ) {
      alert('Please fill in descriptions for all four options (A, B, C, D).');
      return;
    }

    const payload = {
      examId: modalForm.examId || (exams[0]?.id || 'exam-01'),
      questionText: modalForm.questionText.trim(),
      options: [
        { id: 'A', text: modalForm.optA.trim() },
        { id: 'B', text: modalForm.optB.trim() },
        { id: 'C', text: modalForm.optC.trim() },
        { id: 'D', text: modalForm.optD.trim() }
      ],
      correctOption: modalForm.correctOption,
      marks: Number(modalForm.marks) || 3,
      explanation: modalForm.explanation.trim()
    };

    try {
      if (editingQuestion) {
        await examService.updateQuestion(editingQuestion.id, payload);
      } else {
        await examService.createQuestion(payload);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      alert('Error saving question: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this question from the repository?')) return;
    try {
      await examService.deleteQuestion(id);
      await loadData();
    } catch (err) {
      alert('Error deleting question: ' + err.message);
    }
  };

  const safeQuestions = Array.isArray(questions) ? questions : [];

  const filteredQuestions = safeQuestions.filter((q) => {
    const matchesExam = selectedExamId === 'ALL' || q.examId === selectedExamId;
    if (!matchesExam) return false;

    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase().trim();
    const promptMatch = q.questionText?.toLowerCase().includes(term);
    const explMatch = q.explanation?.toLowerCase().includes(term);
    const opts = Array.isArray(q.options) ? q.options : [];
    const optMatch = opts.some((o) => o.text?.toLowerCase().includes(term));

    return promptMatch || explMatch || optMatch;
  });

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
              <h1 className="page-title">
                Question Bank Repository
              </h1>
              <p className="page-subtitle">
                Manage multiple-choice question sets, answer keys, and technical explanations
              </p>
            </div>

            <Button variant="primary" icon={PlusCircle} onClick={handleOpenAdd}>
              Add New Question
            </Button>
          </div>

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
              {/* Exam Select */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '280px' }}>
                <BookOpen size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <select
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="form-select"
                  style={{ width: '100%' }}
                >
                  <option value="ALL">All Examinations ({safeQuestions.length} Questions)</option>
                  {exams.map((ex) => {
                    const count = safeQuestions.filter((q) => q.examId === ex.id).length;
                    return (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({ex.code}) — {count} questions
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
                  style={{ paddingLeft: '2.25rem', width: '100%' }}
                />
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flexShrink: 0 }}>
              Showing <strong>{filteredQuestions.length}</strong> of <strong>{safeQuestions.length}</strong> questions
            </div>
          </div>

          {/* Questions List */}
          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading questions from repository...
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
              {(searchQuery || selectedExamId !== 'ALL') ? (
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
                const assignedExam = exams.find((e) => e.id === q.examId);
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
                            fontSize: '0.9rem',
                            color: 'var(--text-muted)',
                            backgroundColor: 'var(--surface-muted)',
                            padding: '0.2rem 0.5rem',
                            borderRadius: 'var(--radius-sm)'
                          }}
                        >
                          #{idx + 1}
                        </span>
                        <Badge variant="primary">{q.marks || 3} Marks</Badge>
                        <Badge variant="secondary">
                          {assignedExam ? `${assignedExam.title} (${assignedExam.code})` : q.examId}
                        </Badge>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Edit}
                          onClick={() => handleOpenEdit(q)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={Trash2}
                          onClick={() => handleDelete(q.id)}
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
                        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                        gap: '0.625rem',
                        marginBottom: '0.875rem'
                      }}
                    >
                      {optionsList.map((opt) => {
                        const isCorrect = q.correctOption === opt.id;
                        return (
                          <div
                            key={opt.id}
                            style={{
                              padding: '0.65rem 0.875rem',
                              borderRadius: 'var(--radius-sm)',
                              border: `1px solid ${isCorrect ? 'var(--success-border)' : 'var(--border)'}`,
                              backgroundColor: isCorrect ? 'var(--success-subtle)' : 'var(--surface-subtle)',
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
                                  color: 'var(--success)',
                                  fontWeight: 700,
                                  fontSize: '0.75rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '0.2rem',
                                  flexShrink: 0
                                }}
                              >
                                <Check size={14} /> Correct Key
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
                          backgroundColor: 'var(--surface-subtle)',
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

          {/* Add / Edit Question Modal */}
          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={editingQuestion ? 'Edit Question' : 'Add New Question to Bank'}
            maxWidth="640px"
          >
            <form onSubmit={handleSave}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <Input
                  label="Target Examination"
                  as="select"
                  name="examId"
                  value={modalForm.examId}
                  options={exams.map((e) => ({ value: e.id, label: `${e.title} (${e.code})` }))}
                  onChange={(e) => setModalForm({ ...modalForm, examId: e.target.value })}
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
                label="Question Text"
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
                    style={{ flex: 1 }}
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
                    style={{ flex: 1 }}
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
                    style={{ flex: 1 }}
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
                    style={{ flex: 1 }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <Input
                  label="Correct Option Key"
                  as="select"
                  name="correctOption"
                  value={modalForm.correctOption}
                  options={[
                    { value: 'A', label: 'Option A is Correct' },
                    { value: 'B', label: 'Option B is Correct' },
                    { value: 'C', label: 'Option C is Correct' },
                    { value: 'D', label: 'Option D is Correct' }
                  ]}
                  onChange={(e) => setModalForm({ ...modalForm, correctOption: e.target.value })}
                />
              </div>

              <Input
                label="Technical Explanation / Justification"
                as="textarea"
                rows={2}
                placeholder="Explanatory rationale shown in evaluation review..."
                value={modalForm.explanation}
                onChange={(e) => setModalForm({ ...modalForm, explanation: e.target.value })}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  {editingQuestion ? 'Update Question' : 'Save Question to Bank'}
                </Button>
              </div>
            </form>
          </Modal>
        </main>
      </div>
    </div>
  );
};
