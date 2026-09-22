import React from 'react';
import { Bookmark, CheckCircle2, Circle } from 'lucide-react';
import { Card } from '../ui/Card';

export const QuestionNavigator = ({
  totalQuestions,
  currentIndex,
  answers = {},
  markedForReview = [],
  questions = [],
  onSelectIndex,
  isSubmitted = false
}) => {
  const answeredCount = Object.keys(answers).filter(
    (k) => answers[k] !== undefined && answers[k] !== null && answers[k] !== ''
  ).length;
  const reviewCount = markedForReview.length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);

  return (
    <Card style={{ padding: '1.25rem' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1rem',
          paddingBottom: '0.625rem',
          borderBottom: '1px solid var(--border)'
        }}
      >
        <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Question Palette
        </h4>
        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {totalQuestions} Questions
        </span>
      </div>

      {/* Grid of question buttons */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '0.5rem',
          marginBottom: '1.25rem'
        }}
      >
        {Array.from({ length: totalQuestions }).map((_, idx) => {
          const qId = questions[idx]?.id;
          const isAnswered = answers[qId] !== undefined && answers[qId] !== null && answers[qId] !== '';
          const isReview = markedForReview.includes(qId);
          const isCurrent = currentIndex === idx;

          let bg = 'var(--surface-muted)';
          let color = 'var(--text-secondary)';
          let borderColor = 'var(--border)';

          if (isAnswered && isReview) {
            bg = 'var(--success-subtle)';
            color = '#065f46';
            borderColor = 'var(--review)';
          } else if (isAnswered) {
            bg = 'var(--success-subtle)';
            color = '#065f46';
            borderColor = 'var(--success-border)';
          } else if (isReview) {
            bg = 'var(--review-subtle)';
            color = 'var(--review)';
            borderColor = 'var(--review-border)';
          }

          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectIndex(idx)}
              aria-label={`Jump to question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}${isReview ? ', marked for review' : ''}`}
              style={{
                height: '36px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: bg,
                color: isCurrent ? 'var(--text-primary)' : color,
                border: `1.5px solid ${borderColor}`,
                boxShadow: isCurrent ? '0 0 0 2px var(--primary)' : 'none',
                fontWeight: isCurrent ? 800 : 600,
                fontSize: '0.8125rem',
                cursor: 'pointer',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.1s ease'
              }}
            >
              {idx + 1}
              {isReview && (
                <span
                  style={{
                    position: 'absolute',
                    top: '2px',
                    right: '2px',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--review)'
                  }}
                  title="Marked for Review"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Status Legend */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.45rem',
          fontSize: '0.75rem',
          backgroundColor: 'var(--surface-muted)',
          padding: '0.75rem',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#065f46', fontWeight: 600 }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--success)' }} />
            Answered
          </span>
          <span style={{ fontWeight: 700 }}>{answeredCount}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--border-dark)' }} />
            Unanswered
          </span>
          <span style={{ fontWeight: 700 }}>{unansweredCount}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--review)', fontWeight: 600 }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--review)' }} />
            Marked for Review
          </span>
          <span style={{ fontWeight: 700 }}>{reviewCount}</span>
        </div>
      </div>
    </Card>
  );
};
