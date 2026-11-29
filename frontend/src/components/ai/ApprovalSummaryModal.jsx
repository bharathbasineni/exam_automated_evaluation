import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { CheckCircle2, Copy, Download, Info, Check } from 'lucide-react';

export const ApprovalSummaryModal = ({
  isOpen,
  onClose,
  selectedQuestions = [],
  metadata = {}
}) => {
  const [copied, setCopied] = useState(false);

  const totalMarks = selectedQuestions.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);

  const getExportData = () => {
    return {
      metadata: {
        subject: metadata.subject || '',
        topic: metadata.topic || '',
        difficulty: metadata.difficulty || 'MEDIUM',
        exportedAt: new Date().toISOString(),
        totalQuestions: selectedQuestions.length,
        totalMarks
      },
      questions: selectedQuestions.map((q, idx) => ({
        questionNumber: idx + 1,
        questionText: q.questionText,
        options: q.options,
        correctOption: q.correctOption,
        explanation: q.explanation,
        subtopic: q.subtopic,
        marks: q.marks
      }))
    };
  };

  const handleCopyToClipboard = () => {
    const jsonStr = JSON.stringify(getExportData(), null, 2);
    navigator.clipboard.writeText(jsonStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    });
  };

  const handleDownloadJson = () => {
    const jsonStr = JSON.stringify(getExportData(), null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-mcq-${(metadata.topic || 'questions').toLowerCase().replace(/\s+/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Approved Questions Selection Summary"
      maxWidth="680px"
      footer={
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', width: '100%' }}>
          <Button
            variant="outline"
            size="sm"
            icon={copied ? Check : Copy}
            onClick={handleCopyToClipboard}
          >
            {copied ? 'Copied to Clipboard!' : 'Copy JSON'}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            icon={Download}
            onClick={handleDownloadJson}
          >
            Download JSON
          </Button>

          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Informational Persistence Notice */}
        <div
          style={{
            padding: '0.875rem 1rem',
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
          <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>AI Studio Export Bundle:</strong> You can copy or download this JSON bundle
            for archival, syllabus documentation, or sharing. To persist approved questions directly
            into an eligible Exam Service DRAFT exam, use the <strong>Save to Exam</strong> button in the Studio toolbar.
          </div>
        </div>

        {/* Overview Stats */}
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
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Subject</div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              {metadata.subject || 'Not specified'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Topic</div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
              {metadata.topic || 'Not specified'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Questions Approved</div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--primary)' }}>
              {selectedQuestions.length}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Marks</div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--success)' }}>
              {totalMarks} Marks
            </div>
          </div>
        </div>

        {/* Selected Questions List */}
        <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {selectedQuestions.map((q, idx) => (
            <div
              key={idx}
              style={{
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--surface)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.35rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.8125rem', color: 'var(--text-primary)' }}>
                  #{idx + 1}. {q.questionText}
                </span>
                <Badge variant="success" size="sm">
                  Correct: Option {q.correctOption}
                </Badge>
              </div>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                Answer: <em>{q.options?.[q.correctOption] || 'N/A'}</em> • Marks: {q.marks}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
