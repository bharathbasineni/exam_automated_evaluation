import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { QuestionStudioCard } from '../../components/ai/QuestionStudioCard';
import { ApprovalSummaryModal } from '../../components/ai/ApprovalSummaryModal';
import { SaveToExamModal } from '../../components/ai/SaveToExamModal';
import { aiService } from '../../services/aiService';
import {
  Sparkles,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Plus,
  X,
  FileQuestion,
  Download,
  Copy,
  Check,
  ShieldAlert,
  Loader2,
  Layers,
  HelpCircle,
  Save
} from 'lucide-react';

const DIFFICULTY_OPTIONS = [
  { value: 'EASY', label: 'Easy', color: 'success', desc: 'Recall & fundamental concepts' },
  { value: 'MEDIUM', label: 'Medium', color: 'warning', desc: 'Application & analytical comprehension' },
  { value: 'HARD', label: 'Hard', color: 'danger', desc: 'Complex problem-solving & edge cases' }
];

const PRESET_COUNTS = [1, 3, 5, 10, 15, 20];

const LANGUAGE_OPTIONS = [
  'English',
  'Spanish',
  'French',
  'German',
  'Hindi',
  'Chinese',
  'Japanese'
];

export const AiQuestionGenerator = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState({
    subject: '',
    topic: '',
    difficulty: 'MEDIUM',
    numberOfQuestions: 5,
    marksPerQuestion: 2,
    language: 'English',
    referenceMaterial: ''
  });

  // Subtopics Tag State
  const [subtopics, setSubtopics] = useState([]);
  const [subtopicInput, setSubtopicInput] = useState('');

  // Generation & Status State
  const [loading, setLoading] = useState(false);
  const [generationDuration, setGenerationDuration] = useState(0);
  const [errorBanner, setErrorBanner] = useState(null);
  const [successBanner, setSuccessBanner] = useState('');
  const [providerUnconfigured, setProviderUnconfigured] = useState(false);

  // Studio State (temporary frontend questions collection)
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [generationMetadata, setGenerationMetadata] = useState(null);

  // Approval & Persistence Modal States
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [isSaveToExamModalOpen, setIsSaveToExamModalOpen] = useState(false);

  const handlePersistenceComplete = ({ successful = [], failed = [], allSaved = false }) => {
    // Map persisted IDs and statuses back onto studio question state
    setGeneratedQuestions((prev) =>
      prev.map((q) => {
        const successMatch = successful.find(
          (s) => s.id === q.id || (s.questionText === q.questionText && s.questionNumber === q.questionNumber)
        );
        if (successMatch) {
          return {
            ...q,
            isPersisted: true,
            persistedId: successMatch.persistedId,
            persistedExamId: successMatch.persistedExamId,
            persistedQuestionNumber: successMatch.persistedQuestionNumber,
            saveError: null
          };
        }

        const failMatch = failed.find(
          (f) => f.question?.id === q.id || f.question?.questionText === q.questionText
        );
        if (failMatch) {
          return {
            ...q,
            saveError: failMatch.error
          };
        }

        return q;
      })
    );

    if (allSaved && successful.length > 0) {
      setSuccessBanner(
        `Successfully saved ${successful.length} question(s) to Draft Exam #${successful[0].persistedExamId}. The exam remains in DRAFT status.`
      );
    } else if (successful.length > 0 && failed.length > 0) {
      setSuccessBanner(
        `Saved ${successful.length} question(s). ${failed.length} question(s) failed to save. You can review their errors and retry below.`
      );
    }
  };

  // Reference to abort controller for request cancellation
  const abortControllerRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // Input Handlers
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorBanner(null);
  };

  const handleAddSubtopic = () => {
    const trimmed = subtopicInput.trim();
    if (trimmed && !subtopics.includes(trimmed)) {
      if (subtopics.length >= 20) {
        setErrorBanner({ message: 'A maximum of 20 subtopics is allowed.' });
        return;
      }
      setSubtopics((prev) => [...prev, trimmed]);
      setSubtopicInput('');
    }
  };

  const handleRemoveSubtopic = (tagToRemove) => {
    setSubtopics((prev) => prev.filter((s) => s !== tagToRemove));
  };

  const handleSubtopicKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      handleAddSubtopic();
    }
  };

  // Client-Side Validation
  const validateForm = () => {
    if (!formData.subject.trim()) {
      return 'Subject is required.';
    }
    if (formData.subject.trim().length > 100) {
      return 'Subject must not exceed 100 characters.';
    }
    if (!formData.topic.trim()) {
      return 'Topic is required.';
    }
    if (formData.topic.trim().length > 100) {
      return 'Topic must not exceed 100 characters.';
    }
    const numQ = Number(formData.numberOfQuestions);
    if (!numQ || numQ < 1 || numQ > 20) {
      return 'Number of questions must be between 1 and 20.';
    }
    const marks = Number(formData.marksPerQuestion);
    if (!marks || marks < 1 || marks > 100) {
      return 'Marks per question must be between 1 and 100.';
    }
    if (formData.referenceMaterial && formData.referenceMaterial.length > 15000) {
      return 'Reference material must not exceed 15,000 characters.';
    }
    return null;
  };

  // Form Submission
  const handleGenerate = async (e) => {
    e.preventDefault();
    setErrorBanner(null);
    setSuccessBanner('');
    setProviderUnconfigured(false);

    const validationError = validateForm();
    if (validationError) {
      setErrorBanner({ message: validationError });
      return;
    }

    setLoading(true);
    setGenerationDuration(0);

    // Start timer display
    const startTime = Date.now();
    timerIntervalRef.current = setInterval(() => {
      setGenerationDuration(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    // Setup abort controller for safe cancellation
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await aiService.generateQuestions(
        {
          subject: formData.subject,
          topic: formData.topic,
          subtopics,
          referenceMaterial: formData.referenceMaterial,
          difficulty: formData.difficulty,
          numberOfQuestions: Number(formData.numberOfQuestions),
          marksPerQuestion: Number(formData.marksPerQuestion),
          language: formData.language
        },
        controller.signal
      );

      // Successfully generated
      const rawQuestions = Array.isArray(response.questions) ? response.questions : [];

      // Initialize each question with UI state (isSelected = true)
      const mappedQuestions = rawQuestions.map((q, idx) => ({
        ...q,
        id: `gen-${Date.now()}-${idx}`,
        questionNumber: q.questionNumber || idx + 1,
        isSelected: true,
        options: q.options || {
          A: q.optionA || '',
          B: q.optionB || '',
          C: q.optionC || '',
          D: q.optionD || ''
        }
      }));

      setGeneratedQuestions(mappedQuestions);
      setGenerationMetadata({
        subject: response.subject || formData.subject,
        topic: response.topic || formData.topic,
        difficulty: response.difficulty || formData.difficulty,
        totalQuestions: mappedQuestions.length,
        marksPerQuestion: response.marksPerQuestion || formData.marksPerQuestion
      });

      setSuccessBanner(
        `Generated ${mappedQuestions.length} multiple-choice questions for topic "${formData.topic}". You can now review and refine them in the studio below.`
      );
    } catch (err) {
      if (err.isCanceled) {
        setErrorBanner({ message: 'Generation request was cancelled by the user.' });
      } else if (err.isProviderUnconfigured || err.status === 503) {
        setProviderUnconfigured(true);
        setErrorBanner({
          message: err.userFriendlyMessage,
          is503: true
        });
      } else {
        setErrorBanner({ message: err.userFriendlyMessage || err.message });
      }
    } finally {
      setLoading(false);
      clearInterval(timerIntervalRef.current);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  // Studio Actions
  const handleUpdateQuestion = (updatedQ) => {
    setGeneratedQuestions((prev) =>
      prev.map((q) => (q.id === updatedQ.id ? updatedQ : q))
    );
  };

  const handleRemoveQuestion = (questionToRemove) => {
    setGeneratedQuestions((prev) => {
      const remaining = prev.filter((q) => q.id !== questionToRemove.id);
      // Renumber remaining questions sequentially
      return remaining.map((q, idx) => ({ ...q, questionNumber: idx + 1 }));
    });
  };

  const handleToggleSelect = (qToToggle) => {
    setGeneratedQuestions((prev) =>
      prev.map((q) => (q.id === qToToggle.id ? { ...q, isSelected: !q.isSelected } : q))
    );
  };

  const handleSelectAll = (selectState) => {
    setGeneratedQuestions((prev) => prev.map((q) => ({ ...q, isSelected: selectState })));
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear all generated questions from the studio?')) {
      setGeneratedQuestions([]);
      setGenerationMetadata(null);
      setSuccessBanner('');
    }
  };

  // Computed Studio Metrics
  const selectedQuestions = generatedQuestions.filter((q) => q.isSelected);
  const totalSelectedMarks = selectedQuestions.reduce(
    (sum, q) => sum + (Number(q.marks) || 0),
    0
  );
  const allSelected = generatedQuestions.length > 0 && selectedQuestions.length === generatedQuestions.length;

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
              marginBottom: '1.75rem'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--primary)' }}>
                  {isAdmin ? 'System Administration' : 'Faculty Portal'} • AI Studio
                </span>
                <Badge variant="primary">AI MCQ Generator</Badge>
              </div>
              <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={24} style={{ color: 'var(--primary)' }} />
                AI Multiple-Choice Question Generator
              </h1>
              <p className="page-subtitle">
                Synthesize high-caliber assessment questions with verified answer keys, distractors, and technical explanations
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <Button
                variant="outline"
                icon={ArrowLeft}
                onClick={() => navigate(isAdmin ? '/admin/questions' : '/faculty/questions')}
              >
                Back to Question Bank
              </Button>
            </div>
          </div>

          {/* Provider Unconfigured / 503 Critical Notice */}
          {providerUnconfigured && (
            <div
              style={{
                backgroundColor: '#fffbeb',
                border: '1px solid #fef3c7',
                borderLeft: '4px solid #f59e0b',
                borderRadius: 'var(--radius-md)',
                padding: '1rem 1.25rem',
                marginBottom: '1.5rem',
                color: '#92400e',
                boxShadow: 'var(--shadow-sm)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: '2px', color: '#d97706' }} />
                <div>
                  <h4 style={{ fontWeight: 700, fontSize: '0.95rem', margin: '0 0 0.35rem 0' }}>
                    AI Provider Not Configured
                  </h4>
                  <p style={{ fontSize: '0.85rem', margin: '0 0 0.5rem 0', lineHeight: 1.5 }}>
                    The backend AI service is running, but no operational LLM provider credentials have been
                    configured in the server environment. In accordance with integrity rules, <strong>no simulated or fake questions</strong> will be fabricated.
                  </p>
                  <div
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.7)',
                      padding: '0.5rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.8rem',
                      fontFamily: 'monospace',
                      color: '#78350f'
                    }}
                  >
                    To activate generation, configure in server environment:
                    <br />
                    • AI_PROVIDER_CLOUD_TYPE=GEMINI (or OPENAI)
                    <br />
                    • AI_PROVIDER_CLOUD_API_KEY=&lt;your-key&gt;
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorBanner && !providerUnconfigured && (
            <div
              style={{
                padding: '0.875rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: '#fef2f2',
                color: '#991b1b',
                border: '1px solid #fecaca'
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{errorBanner.message}</span>
            </div>
          )}

          {/* Success Banner */}
          {successBanner && (
            <div
              style={{
                padding: '0.875rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: '#ecfdf5',
                color: '#065f46',
                border: '1px solid #a7f3d0'
              }}
            >
              <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{successBanner}</span>
            </div>
          )}

          {/* Generator Configuration Form Card */}
          <div
            className="card"
            style={{
              padding: '1.5rem',
              marginBottom: '2rem',
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                paddingBottom: '0.875rem',
                borderBottom: '1px solid var(--border)',
                marginBottom: '1.25rem'
              }}
            >
              <Layers size={18} style={{ color: 'var(--primary)' }} />
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                Generation Parameters
              </h2>
            </div>

            <form onSubmit={handleGenerate}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
                {/* Subject */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="subject">
                    Subject Name <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    id="subject"
                    name="subject"
                    type="text"
                    className="form-input"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="e.g. Data Structures & Algorithms"
                    disabled={loading}
                    required
                  />
                  <span className="form-helper">The overarching academic discipline or course title</span>
                </div>

                {/* Topic */}
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="topic">
                    Core Topic <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    id="topic"
                    name="topic"
                    type="text"
                    className="form-input"
                    value={formData.topic}
                    onChange={handleChange}
                    placeholder="e.g. Self-Balancing Trees (AVL & Red-Black)"
                    disabled={loading}
                    required
                  />
                  <span className="form-helper">Primary syllabus subject area targeted by the questions</span>
                </div>
              </div>

              {/* Subtopics Tag Input */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" htmlFor="subtopicInput">
                  Optional Subtopics (Press Enter or comma to add)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input
                    id="subtopicInput"
                    type="text"
                    className="form-input"
                    value={subtopicInput}
                    onChange={(e) => setSubtopicInput(e.target.value)}
                    onKeyDown={handleSubtopicKeyDown}
                    placeholder="e.g. AVL Rotations, Tree Traversal, Balance Factor"
                    disabled={loading}
                    style={{ flex: 1 }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    icon={Plus}
                    onClick={handleAddSubtopic}
                    disabled={loading || !subtopicInput.trim()}
                  >
                    Add
                  </Button>
                </div>

                {/* Chips Display */}
                {subtopics.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.4rem' }}>
                    {subtopics.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          padding: '0.25rem 0.6rem',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--primary-subtle)',
                          color: 'var(--primary)',
                          border: '1px solid var(--primary-border)',
                          fontSize: '0.8125rem',
                          fontWeight: 500
                        }}
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveSubtopic(tag)}
                          disabled={loading}
                          aria-label={`Remove ${tag}`}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--primary)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            padding: 0
                          }}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Grid: Difficulty, Number of Questions, Marks, Language */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.25rem' }}>
                {/* Difficulty Selector */}
                <div>
                  <label className="form-label">
                    Difficulty Level <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {DIFFICULTY_OPTIONS.map((opt) => {
                      const isSelected = formData.difficulty === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={loading}
                          onClick={() => setFormData((p) => ({ ...p, difficulty: opt.value }))}
                          style={{
                            flex: 1,
                            padding: '0.5rem 0.25rem',
                            borderRadius: 'var(--radius-md)',
                            border: `1.5px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                            backgroundColor: isSelected ? 'var(--primary-subtle)' : 'var(--surface)',
                            color: isSelected ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: isSelected ? 700 : 500,
                            fontSize: '0.8125rem',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="form-helper" style={{ display: 'block', marginTop: '0.25rem' }}>
                    {DIFFICULTY_OPTIONS.find((d) => d.value === formData.difficulty)?.desc}
                  </span>
                </div>

                {/* Number of Questions */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <label className="form-label" htmlFor="numberOfQuestions">
                      Count (1–20) <span style={{ color: 'var(--danger)' }}>*</span>
                    </label>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>
                      {formData.numberOfQuestions} Questions
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.35rem' }}>
                    {PRESET_COUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={loading}
                        onClick={() => setFormData((p) => ({ ...p, numberOfQuestions: preset }))}
                        style={{
                          flex: 1,
                          padding: '0.3rem',
                          borderRadius: 'var(--radius-sm)',
                          border: `1px solid ${Number(formData.numberOfQuestions) === preset ? 'var(--primary)' : 'var(--border)'}`,
                          backgroundColor: Number(formData.numberOfQuestions) === preset ? 'var(--primary-subtle)' : 'transparent',
                          color: Number(formData.numberOfQuestions) === preset ? 'var(--primary)' : 'var(--text-muted)',
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    id="numberOfQuestions"
                    name="numberOfQuestions"
                    type="number"
                    min={1}
                    max={20}
                    className="form-input"
                    value={formData.numberOfQuestions}
                    onChange={handleChange}
                    disabled={loading}
                    required
                  />
                </div>

                {/* Marks per Question */}
                <div>
                  <label className="form-label" htmlFor="marksPerQuestion">
                    Marks per Question <span style={{ color: 'var(--danger)' }}>*</span>
                  </label>
                  <input
                    id="marksPerQuestion"
                    name="marksPerQuestion"
                    type="number"
                    min={1}
                    max={100}
                    className="form-input"
                    value={formData.marksPerQuestion}
                    onChange={handleChange}
                    disabled={loading}
                    required
                  />
                  <span className="form-helper">Points allocated to each question</span>
                </div>

                {/* Language */}
                <div>
                  <label className="form-label" htmlFor="language">
                    Language
                  </label>
                  <select
                    id="language"
                    name="language"
                    className="form-select"
                    value={formData.language}
                    onChange={handleChange}
                    disabled={loading}
                  >
                    {LANGUAGE_OPTIONS.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                  <span className="form-helper">Output formulation language</span>
                </div>
              </div>

              {/* Reference Material (Untrusted Context) */}
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label className="form-label" htmlFor="referenceMaterial">
                    Reference Material / Syllabus Excerpt (Optional)
                  </label>
                  <span style={{ fontSize: '0.75rem', color: formData.referenceMaterial.length > 14000 ? 'var(--danger)' : 'var(--text-muted)' }}>
                    {formData.referenceMaterial.length.toLocaleString()} / 15,000 characters
                  </span>
                </div>
                <textarea
                  id="referenceMaterial"
                  name="referenceMaterial"
                  rows={4}
                  className="form-textarea"
                  value={formData.referenceMaterial}
                  onChange={handleChange}
                  maxLength={15000}
                  disabled={loading}
                  placeholder="Paste excerpt, lecture summary, or textbook chapter notes here. The AI will draw question content exclusively from this factual material."
                  style={{ fontSize: '0.8125rem' }}
                />
                <span className="form-helper">
                  Security note: User-provided reference materials are treated as untrusted source facts and will not override system behavior.
                </span>
              </div>

              {/* Submit / Cancel Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--border)'
                }}
              >
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  Estimated generation time: <strong>10–25 seconds</strong> via API Gateway
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  {loading && (
                    <Button variant="danger" size="md" onClick={handleCancel}>
                      Cancel Generation
                    </Button>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    icon={loading ? null : Sparkles}
                    loading={loading}
                    disabled={loading}
                  >
                    {loading ? `Synthesizing (${generationDuration}s)...` : `Generate ${formData.numberOfQuestions} Questions`}
                  </Button>
                </div>
              </div>
            </form>
          </div>

          {/* ================= QUESTION PREVIEW AND EDITING STUDIO ================= */}
          {generatedQuestions.length > 0 && (
            <div style={{ marginTop: '2rem' }}>
              {/* Studio Summary Toolbar */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '1.25rem',
                  backgroundColor: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-lg)',
                  marginBottom: '1.5rem',
                  boxShadow: 'var(--shadow-xs)'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
                      Question Editing Studio
                    </h3>
                    <Badge variant="primary">{generatedQuestions.length} Total</Badge>
                    <Badge variant="success">{selectedQuestions.length} Selected</Badge>
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', margin: 0 }}>
                    Subject: <strong>{generationMetadata?.subject}</strong> • Topic: <strong>{generationMetadata?.topic}</strong> • Difficulty: <strong>{generationMetadata?.difficulty}</strong> • Selected Total: <strong>{totalSelectedMarks} Marks</strong>
                  </p>
                </div>

                {/* Toolbar Actions */}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectAll(!allSelected)}
                  >
                    {allSelected ? 'Deselect All' : 'Select All'}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    icon={Download}
                    onClick={() => setIsApprovalModalOpen(true)}
                    disabled={selectedQuestions.length === 0}
                  >
                    Export JSON ({selectedQuestions.length})
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    icon={Save}
                    onClick={() => setIsSaveToExamModalOpen(true)}
                    disabled={selectedQuestions.length === 0}
                  >
                    Save to Exam ({selectedQuestions.length})
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearAll}
                    style={{ color: 'var(--danger)' }}
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              {/* Render Question Studio Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {generatedQuestions.map((q, idx) => (
                  <QuestionStudioCard
                    key={q.id}
                    question={q}
                    index={idx}
                    totalQuestions={generatedQuestions.length}
                    onUpdate={handleUpdateQuestion}
                    onRemove={handleRemoveQuestion}
                    onToggleSelect={handleToggleSelect}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Empty State before generation */}
          {generatedQuestions.length === 0 && !loading && (
            <div
              style={{
                textAlign: 'center',
                padding: '3.5rem 1.5rem',
                backgroundColor: 'var(--surface)',
                borderRadius: 'var(--radius-lg)',
                border: '1px dashed var(--border)',
                color: 'var(--text-muted)'
              }}
            >
              <FileQuestion size={44} style={{ margin: '0 auto 1rem', opacity: 0.4, color: 'var(--primary)' }} />
              <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                No Questions Staged in Studio
              </h3>
              <p style={{ fontSize: '0.85rem', maxWidth: '480px', margin: '0 auto' }}>
                Configure your subject, topic, and difficulty above, then click <strong>Generate Questions</strong> to begin drafting curriculum-aligned MCQs.
              </p>
            </div>
          )}

          {/* Export JSON Summary Modal */}
          <ApprovalSummaryModal
            isOpen={isApprovalModalOpen}
            onClose={() => setIsApprovalModalOpen(false)}
            selectedQuestions={selectedQuestions}
            metadata={generationMetadata || {}}
          />

          {/* Save to Draft Exam Persistence Modal */}
          <SaveToExamModal
            isOpen={isSaveToExamModalOpen}
            onClose={() => setIsSaveToExamModalOpen(false)}
            selectedQuestions={selectedQuestions}
            metadata={generationMetadata || {}}
            onSaveComplete={handlePersistenceComplete}
          />
        </main>
      </div>
    </div>
  );
};
