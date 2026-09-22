import React from 'react';
import { CheckCircle, XCircle, AlertCircle, Clock, Award } from 'lucide-react';
import { Badge } from '../common/Badge';

export const ResultCard = ({ result }) => {
  if (!result) return null;

  const isPassed = result.status === 'PASSED';
  const minutes = Math.floor((result.timeSpentSeconds || 0) / 60);
  const seconds = (result.timeSpentSeconds || 0) % 60;

  return (
    <div
      className="card"
      style={{
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        borderTop: `6px solid ${isPassed ? 'var(--success)' : 'var(--danger)'}`,
        boxShadow: 'var(--shadow-md)'
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1.5rem',
          marginBottom: '2rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.5rem' }}>
            <Badge variant={isPassed ? 'success' : 'danger'}>
              {isPassed ? 'PASSED' : 'NEEDS IMPROVEMENT'}
            </Badge>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Completed on {new Date(result.completedAt).toLocaleDateString()}
            </span>
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
            {result.examTitle}
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Student: {result.studentName} ({result.studentRoll})
          </p>
        </div>

        {/* Score Circle / Box */}
        <div
          style={{
            padding: '1.25rem 2rem',
            backgroundColor: isPassed ? 'var(--success-light)' : 'var(--danger-light)',
            border: `1px solid ${isPassed ? 'var(--success-border)' : 'var(--danger-border)'}`,
            borderRadius: 'var(--radius-lg)',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              fontSize: '2.5rem',
              fontWeight: 800,
              color: isPassed ? '#065f46' : '#991b1b',
              lineHeight: 1
            }}
          >
            {result.scoreObtained}
            <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              /{result.maxScore}
            </span>
          </div>
          <div
            style={{
              fontSize: '0.85rem',
              fontWeight: 700,
              color: isPassed ? 'var(--success)' : 'var(--danger)',
              marginTop: '0.35rem'
            }}
          >
            {result.percentage}% Aggregate Score
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
          gap: '1rem',
          padding: '1.25rem',
          backgroundColor: 'var(--surface-alt)',
          borderRadius: 'var(--radius-md)'
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
            Total Questions
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{result.totalQuestions}</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: '#065f46', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <CheckCircle size={14} /> Correct
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success)' }}>
            {result.correctCount}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: '#991b1b', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <XCircle size={14} /> Incorrect
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--danger)' }}>
            {result.incorrectCount}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <AlertCircle size={14} /> Unanswered
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--secondary)' }}>
            {result.unansweredCount}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}>
            <Clock size={14} /> Time Taken
          </div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
            {minutes}m {seconds}s
          </div>
        </div>
      </div>
    </div>
  );
};
