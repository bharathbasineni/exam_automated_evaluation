import React from 'react';
import { Trash2, AlertCircle, CheckCircle2, RotateCcw, Check, Sparkles } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const QuestionStudioCard = ({
  question,
  index,
  totalQuestions,
  onUpdate,
  onRemove,
  onToggleSelect
}) => {
  const {
    questionNumber,
    questionText = '',
    options = {},
    correctOption = 'A',
    explanation = '',
    subtopic = '',
    marks = 2,
    isSelected = true,
    isPersisted = false,
    persistedId = null,
    persistedExamId = null,
    persistedQuestionNumber = null,
    saveError = null
  } = question;

  // Real-time validation checks
  const isQuestionTextBlank = !questionText.trim();
  const missingOptions = OPTION_KEYS.filter((k) => !options[k] || !options[k].trim());

  // Check for duplicate options
  const optionValues = OPTION_KEYS.map((k) => (options[k] || '').trim().toLowerCase());
  const hasDuplicateOptions = new Set(optionValues.filter(Boolean)).size < optionValues.filter(Boolean).length;

  const hasErrors = isQuestionTextBlank || missingOptions.length > 0 || hasDuplicateOptions;

  const handleOptionChange = (key, value) => {
    if (isPersisted) return;
    onUpdate({
      ...question,
      options: {
        ...options,
        [key]: value
      },
      [`option${key}`]: value
    });
  };

  return (
    <div
      className="card"
      style={{
        padding: '1.25rem',
        marginBottom: '1.25rem',
        border: isSelected
          ? '1px solid var(--primary-border)'
          : '1px solid var(--border)',
        boxShadow: isSelected ? 'var(--shadow-sm)' : 'none',
        backgroundColor: 'var(--surface)',
        transition: 'all 0.2s ease'
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          paddingBottom: '0.875rem',
          borderBottom: '1px solid var(--border)',
          marginBottom: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              cursor: isPersisted ? 'not-allowed' : 'pointer',
              fontWeight: 700,
              fontSize: '0.95rem',
              color: 'var(--text-primary)'
            }}
          >
            <input
              type="checkbox"
              checked={!!isSelected}
              disabled={isPersisted}
              onChange={() => onToggleSelect(question)}
              title={isPersisted ? `Already saved to Exam #${persistedExamId}` : ''}
              style={{
                width: '18px',
                height: '18px',
                accentColor: 'var(--primary)',
                cursor: isPersisted ? 'not-allowed' : 'pointer'
              }}
            />
            <span>Question {persistedQuestionNumber || questionNumber || index + 1} of {totalQuestions}</span>
          </label>

          <Badge variant="primary">
            {marks} {marks === 1 ? 'Mark' : 'Marks'}
          </Badge>

          {isPersisted && (
            <Badge variant="success" icon={CheckCircle2}>
              Saved to Exam #{persistedExamId} (ID #{persistedId})
            </Badge>
          )}

          {subtopic && (
            <span
              style={{
                fontSize: '0.75rem',
                padding: '0.2rem 0.5rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--surface-muted)',
                color: 'var(--text-secondary)',
                fontWeight: 500
              }}
            >
              {subtopic}
            </span>
          )}

          {hasErrors && !isPersisted && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.25rem',
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--danger)',
                backgroundColor: 'var(--danger-subtle)',
                padding: '0.2rem 0.5rem',
                borderRadius: 'var(--radius-sm)'
              }}
            >
              <AlertCircle size={13} /> Needs Attention
            </span>
          )}
        </div>

        {/* Card Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Regeneration is disabled as single-question regeneration is not supported in Phase 2A backend */}
          <button
            type="button"
            disabled
            className="btn btn-ghost btn-sm"
            style={{
              opacity: 0.5,
              cursor: 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.75rem',
              color: 'var(--text-muted)'
            }}
            title="Single-question regeneration is not supported by the backend in Phase 2A. Use 'Generate Questions' to request a new batch."
          >
            <RotateCcw size={13} />
            <span>Regenerate (Unavailable)</span>
          </button>

          <button
            type="button"
            disabled={isPersisted}
            onClick={() => onRemove(question)}
            className="btn btn-ghost btn-sm"
            style={{
              color: isPersisted ? 'var(--text-muted)' : 'var(--danger)',
              cursor: isPersisted ? 'not-allowed' : 'pointer',
              opacity: isPersisted ? 0.4 : 1,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.75rem',
              padding: '0.25rem 0.5rem'
            }}
            title={isPersisted ? 'Persisted questions cannot be removed from the studio' : 'Remove this question from the set'}
          >
            <Trash2 size={14} />
            <span>Remove</span>
          </button>
        </div>
      </div>

      {/* Persistence Error Alert */}
      {saveError && (
        <div
          style={{
            padding: '0.6rem 0.85rem',
            marginBottom: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--danger-subtle)',
            color: 'var(--danger)',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            lineHeight: 1.4
          }}
        >
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Persistence Error:</strong> {saveError}
          </div>
        </div>
      )}

      {/* Validation Warning Callouts */}
      {isQuestionTextBlank && (
        <div
          style={{
            padding: '0.5rem 0.75rem',
            marginBottom: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--danger-subtle)',
            color: 'var(--danger)',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          <AlertCircle size={14} /> Question text cannot be blank.
        </div>
      )}

      {hasDuplicateOptions && (
        <div
          style={{
            padding: '0.5rem 0.75rem',
            marginBottom: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--warning-subtle)',
            color: 'var(--warning)',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          <AlertCircle size={14} /> Warning: Two or more options have identical text. Please ensure all 4 options are distinct.
        </div>
      )}

      {/* Question Text Input */}
      <div className="form-group" style={{ marginBottom: '1rem' }}>
        <label className="form-label" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
          Question Statement <span style={{ color: 'var(--danger)' }}>*</span>
        </label>
        <textarea
          className="form-textarea"
          rows={3}
          value={questionText}
          disabled={isPersisted}
          onChange={(e) => onUpdate({ ...question, questionText: e.target.value })}
          placeholder="Enter the question text testing a core concept..."
          style={{
            width: '100%',
            borderColor: isQuestionTextBlank ? 'var(--danger)' : undefined,
            backgroundColor: isPersisted ? 'var(--surface-muted)' : undefined,
            cursor: isPersisted ? 'not-allowed' : undefined
          }}
        />
      </div>

      {/* Options Editing Grid */}
      <div style={{ marginBottom: '1rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.5rem'
          }}
        >
          <label className="form-label" style={{ fontSize: '0.8125rem', fontWeight: 600, margin: 0 }}>
            Options & Correct Answer Key <span style={{ color: 'var(--danger)' }}>*</span>
          </label>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Select the radio indicator corresponding to the correct answer.
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
          {OPTION_KEYS.map((key) => {
            const isCorrect = correctOption === key;
            const isOptionBlank = !options[key] || !options[key].trim();

            return (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  padding: '0.5rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: isCorrect
                    ? '1.5px solid var(--success)'
                    : isOptionBlank
                    ? '1.5px solid var(--danger)'
                    : '1px solid var(--border)',
                  backgroundColor: isCorrect ? 'var(--success-subtle)' : isPersisted ? 'var(--surface-muted)' : 'var(--surface)',
                  transition: 'border-color 0.15s ease'
                }}
              >
                {/* Radio Selector for Correct Answer */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    cursor: isPersisted ? 'not-allowed' : 'pointer',
                    userSelect: 'none',
                    flexShrink: 0
                  }}
                  title={isPersisted ? 'Question already persisted' : `Mark Option ${key} as the correct answer`}
                >
                  <input
                    type="radio"
                    name={`correct-option-${index}`}
                    checked={isCorrect}
                    disabled={isPersisted}
                    onChange={() => onUpdate({ ...question, correctOption: key })}
                    style={{
                      width: '16px',
                      height: '16px',
                      accentColor: 'var(--success)',
                      cursor: isPersisted ? 'not-allowed' : 'pointer'
                    }}
                  />
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: '0.875rem',
                      marginLeft: '0.4rem',
                      color: isCorrect ? 'var(--success)' : 'var(--text-primary)'
                    }}
                  >
                    {key}:
                  </span>
                </label>

                {/* Option Text Input */}
                <input
                  type="text"
                  className="form-input"
                  value={options[key] || ''}
                  disabled={isPersisted}
                  onChange={(e) => handleOptionChange(key, e.target.value)}
                  placeholder={`Option ${key} text...`}
                  style={{
                    flex: 1,
                    fontSize: '0.8125rem',
                    padding: '0.4rem 0.6rem',
                    borderColor: isOptionBlank ? 'var(--danger)' : undefined,
                    backgroundColor: isCorrect ? '#ffffff' : isPersisted ? 'var(--surface-muted)' : undefined,
                    cursor: isPersisted ? 'not-allowed' : undefined
                  }}
                />

                {isCorrect && (
                  <Badge variant="success" size="sm">
                    Correct Key
                  </Badge>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Explanation and Subtopic/Marks Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem' }}>
        {/* Explanation */}
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label" style={{ fontSize: '0.8125rem', fontWeight: 600 }}>
            Explanation / Justification
          </label>
          <textarea
            className="form-textarea"
            rows={2}
            value={explanation}
            disabled={isPersisted}
            onChange={(e) => onUpdate({ ...question, explanation: e.target.value })}
            placeholder="Explain why the selected option is correct and why other options are invalid..."
            style={{
              width: '100%',
              fontSize: '0.8125rem',
              backgroundColor: isPersisted ? 'var(--surface-muted)' : undefined,
              cursor: isPersisted ? 'not-allowed' : undefined
            }}
          />
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.25rem' }}>
            Note: Explanation and Subtopic are preserved in the AI studio and JSON export, but are omitted from the database record by the Question entity.
          </span>
        </div>

        {/* Subtopic & Marks */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.2rem' }}>
              Subtopic
            </label>
            <input
              type="text"
              className="form-input"
              value={subtopic}
              disabled={isPersisted}
              onChange={(e) => onUpdate({ ...question, subtopic: e.target.value })}
              placeholder="e.g. Binary Trees"
              style={{
                fontSize: '0.8125rem',
                padding: '0.4rem 0.6rem',
                backgroundColor: isPersisted ? 'var(--surface-muted)' : undefined,
                cursor: isPersisted ? 'not-allowed' : undefined
              }}
            />
          </div>

          <div>
            <label className="form-label" style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.2rem' }}>
              Marks
            </label>
            <input
              type="number"
              min={1}
              max={100}
              className="form-input"
              value={marks}
              disabled={isPersisted}
              onChange={(e) => onUpdate({ ...question, marks: Math.max(1, Number(e.target.value) || 1) })}
              style={{
                fontSize: '0.8125rem',
                padding: '0.4rem 0.6rem',
                backgroundColor: isPersisted ? 'var(--surface-muted)' : undefined,
                cursor: isPersisted ? 'not-allowed' : undefined
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
