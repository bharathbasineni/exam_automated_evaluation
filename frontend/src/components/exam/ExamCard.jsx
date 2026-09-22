import React from 'react';
import { Clock, HelpCircle, Award, BookOpen, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export const ExamCard = ({
  exam,
  onStart,
  onViewInstructions,
  isCompleted = false,
  completedResult = null,
  isAdminView = false,
  onEdit,
  onDelete,
  onTogglePublish
}) => {
  if (!exam) return null;

  // Determine status badge accurately reflecting mock data status
  let statusBadge = { variant: 'primary', label: 'Published' };
  if (isCompleted || completedResult) {
    statusBadge = { variant: 'success', label: 'Completed' };
  } else if (exam.status === 'DRAFT') {
    statusBadge = { variant: 'secondary', label: 'Draft' };
  } else if (exam.status === 'PUBLISHED') {
    statusBadge = { variant: 'primary', label: 'Published' };
  } else {
    statusBadge = { variant: 'secondary', label: exam.status };
  }

  const isDraft = exam.status === 'DRAFT';

  return (
    <Card
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%'
      }}
    >
      <div>
        {/* Top meta row: Subject/Department & Status Badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.5rem',
            marginBottom: '0.75rem'
          }}
        >
          <span
            style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            {exam.code ? `${exam.code} • ` : ''}{exam.subject || 'Not provided'}
          </span>
          <Badge variant={statusBadge.variant}>
            {statusBadge.label}
          </Badge>
        </div>

        {/* Title */}
        <h3
          style={{
            fontSize: '1.0625rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '0.4rem',
            lineHeight: 1.35
          }}
        >
          {exam.title}
        </h3>

        {/* Description */}
        <p
          style={{
            fontSize: '0.8125rem',
            color: 'var(--text-secondary)',
            marginBottom: '1rem',
            lineHeight: 1.45,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {exam.description || 'Academic examination assessment module.'}
        </p>

        {/* Metadata Details Grid */}
        <div className="exam-meta-grid" style={{ marginBottom: '1.125rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
            <Clock size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <span>{exam.durationMinutes} Minutes</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
            <HelpCircle size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <span>{exam.totalQuestions != null ? `${exam.totalQuestions} Questions` : 'Questions: Not provided'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
            <Award size={14} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <span>{exam.totalMarks != null ? `${exam.totalMarks} Marks` : 'Marks: Not provided'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
            <CheckCircle2 size={14} style={{ color: 'var(--success)', flexShrink: 0 }} />
            <span>{exam.passingMarks != null && exam.passingMarks !== 'Not provided' ? `${exam.passingMarks} Pass Mark` : 'Pass Mark: Not provided'}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
        {isAdminView ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onTogglePublish && onTogglePublish(exam.id)}
              style={{ flex: 1 }}
            >
              {exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onEdit && onEdit(exam.id)}
            >
              Edit
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => onDelete && onDelete(exam.id)}
            >
              Delete
            </Button>
          </>
        ) : (
          <>
            {onViewInstructions && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewInstructions(exam)}
                style={{ flex: 1 }}
              >
                Instructions
              </Button>
            )}

            <Button
              variant={isDraft ? 'secondary' : 'primary'}
              size="sm"
              icon={isDraft ? null : ArrowRight}
              disabled={isDraft}
              onClick={() => onStart && onStart(exam.id)}
              style={{ flex: 1 }}
            >
              {isDraft ? 'Unpublished' : isCompleted ? 'Retake Exam' : 'Start Exam'}
            </Button>
          </>
        )}
      </div>
    </Card>
  );
};
