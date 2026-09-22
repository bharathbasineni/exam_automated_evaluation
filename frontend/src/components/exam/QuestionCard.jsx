import React from 'react';
import { Bookmark, RotateCcw } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export const QuestionCard = ({
  question,
  currentIndex,
  totalQuestions,
  selectedOption,
  isMarkedForReview,
  onSelectOption,
  onClearOption,
  onToggleReview,
  isSubmitted = false
}) => {
  if (!question) return null;

  return (
    <Card style={{ padding: '1.75rem 2rem', marginBottom: '1.25rem' }}>
      {/* Header: Question index, marks badge, clear choice & review toggle */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem',
          paddingBottom: '1rem',
          borderBottom: '1px solid var(--border)',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
          <span
            style={{
              fontWeight: 700,
              fontSize: '1.05rem',
              color: 'var(--text-primary)'
            }}
          >
            Question {currentIndex + 1}
          </span>
          <span style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            of {totalQuestions}
          </span>
          <Badge variant="primary">{question.marks || 3} Marks</Badge>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {!isSubmitted && selectedOption && (
            <button
              type="button"
              onClick={onClearOption}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
              title="Clear selected answer"
            >
              <RotateCcw size={13} />
              <span>Clear Choice</span>
            </button>
          )}

          {!isSubmitted && (
            <button
              type="button"
              onClick={onToggleReview}
              className="btn btn-sm"
              style={{
                fontSize: '0.775rem',
                backgroundColor: isMarkedForReview ? 'var(--review-subtle)' : 'var(--surface)',
                borderColor: isMarkedForReview ? 'var(--review-border)' : 'var(--border)',
                color: isMarkedForReview ? 'var(--review)' : 'var(--text-secondary)'
              }}
              aria-pressed={isMarkedForReview}
            >
              <Bookmark size={14} fill={isMarkedForReview ? 'currentColor' : 'none'} />
              <span>{isMarkedForReview ? 'Marked for Review' : 'Mark for Review'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Question Text */}
      <div
        style={{
          fontSize: '1.05rem',
          fontWeight: 600,
          color: 'var(--text-primary)',
          lineHeight: 1.5,
          marginBottom: '1.5rem'
        }}
      >
        {question.questionText}
      </div>

      {/* Options List */}
      <div
        role="radiogroup"
        aria-label={`Options for Question ${currentIndex + 1}`}
        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
      >
        {question.options &&
          question.options.map((opt) => {
            const isSelected = selectedOption === opt.id;
            return (
              <div
                key={opt.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSubmitted ? -1 : 0}
                onClick={() => !isSubmitted && onSelectOption(opt.id)}
                onKeyDown={(e) => {
                  if (!isSubmitted && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    onSelectOption(opt.id);
                  }
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.875rem',
                  padding: '0.875rem 1.125rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${
                    isSelected ? 'var(--primary)' : 'var(--border)'
                  }`,
                  backgroundColor: isSelected
                    ? 'var(--primary-subtle)'
                    : 'var(--surface)',
                  cursor: isSubmitted ? 'default' : 'pointer',
                  outline: 'none',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease'
                }}
              >
                <div
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    border: `1.5px solid ${
                      isSelected ? 'var(--primary)' : 'var(--border-dark)'
                    }`,
                    backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                    color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.8125rem',
                    flexShrink: 0
                  }}
                >
                  {opt.id}
                </div>

                <span
                  style={{
                    fontSize: '0.9rem',
                    fontWeight: isSelected ? 600 : 400,
                    color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                    lineHeight: 1.45
                  }}
                >
                  {opt.text}
                </span>
              </div>
            );
          })}
      </div>
    </Card>
  );
};
