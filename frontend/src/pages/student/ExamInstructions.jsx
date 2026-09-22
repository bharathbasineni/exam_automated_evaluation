import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import {
  Clock,
  HelpCircle,
  Award,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  FileText,
  User,
  CheckCircle2
} from 'lucide-react';

export const ExamInstructions = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [exam, setExam] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    const fetchExamAndAssignment = async () => {
      try {
        if (!user?.id) {
          setExam(null);
          setAssignment(null);
          setLoading(false);
          return;
        }
        const studentId = user.id;
        const [data, asgn] = await Promise.all([
          examService.getExamById(id),
          assignmentService.getAssignmentByExamAndStudent(id, studentId)
        ]);
        setExam(data);
        setAssignment(asgn);
      } catch (err) {
        console.error('Failed to load exam instructions', err);
      } finally {
        setLoading(false);
      }
    };
    fetchExamAndAssignment();
  }, [id, user]);

  const candidateId = user?.identifier || user?.rollNumber || 'Not provided';
  const isPublished = exam?.status === 'PUBLISHED';
  const isCompleted = assignment?.status === 'COMPLETED';

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)' }}>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)' }}>Loading Examination Instructions...</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.25rem' }}>Fetching syllabus and guidelines</p>
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--background)', padding: '2rem' }}>
        <Card style={{ maxWidth: '460px', textAlign: 'center', padding: '2.5rem' }}>
          <AlertTriangle size={36} style={{ color: 'var(--danger)', margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Examination Not Found</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
            The requested assessment could not be located in the repository.
          </p>
          <Button variant="primary" onClick={() => navigate('/student/exams')}>
            Back to Available Exams
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--background)', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header
        style={{
          height: 'var(--topbar-height)',
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.5rem',
          position: 'sticky',
          top: 0,
          zIndex: 80
        }}
      >
        <Link to="/" className="brand-wordmark">
          <div className="brand-icon">E</div>
          <span>Exam Evaluation Engine</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
            <User size={14} style={{ color: 'var(--text-muted)' }} />
            <span>Candidate: <strong>{candidateId}</strong></span>
          </div>
          <Badge variant="primary">Student Portal</Badge>
        </div>
      </header>

      {/* Main Instructions Card */}
      <main style={{ flex: 1, padding: '2rem 1.25rem', display: 'flex', justifyContent: 'center' }}>
        <div style={{ width: '100%', maxWidth: '840px' }}>
          {/* Back link */}
          <div style={{ marginBottom: '1rem' }}>
            <button
              onClick={() => navigate('/student/exams')}
              className="btn btn-ghost btn-sm"
              style={{ paddingLeft: 0, color: 'var(--text-muted)' }}
            >
              <ArrowLeft size={14} />
              <span>Back to Available Exams</span>
            </button>
          </div>

          <Card style={{ padding: '2.25rem' }}>
            {/* Header / Title */}
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {exam.code && <Badge variant="primary">{exam.code}</Badge>}
                  <Badge variant="secondary">{exam.subject || 'Not provided'}</Badge>
                </div>
                <Badge variant={isPublished ? 'success' : 'secondary'}>
                  {isPublished ? 'Published' : 'Draft / Unpublished'}
                </Badge>
              </div>

              <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3, marginBottom: '0.35rem' }}>
                {exam.title}
              </h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                {exam.description || 'Academic examination assessment module.'}
              </p>
            </div>

            {/* Specifications Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '1rem',
                backgroundColor: 'var(--surface-muted)',
                padding: '1.25rem',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                marginBottom: '1.75rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Duration</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Clock size={16} style={{ color: 'var(--primary)' }} />
                  {exam.durationMinutes} Minutes
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Total Questions</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <HelpCircle size={16} style={{ color: 'var(--primary)' }} />
                  {exam.totalQuestions != null ? `${exam.totalQuestions} Questions` : 'Not provided'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Total Marks</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Award size={16} style={{ color: 'var(--primary)' }} />
                  {exam.totalMarks != null ? `${exam.totalMarks} Marks` : 'Not provided'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>Passing Marks</div>
                <div style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ShieldCheck size={16} style={{ color: 'var(--success)' }} />
                  {exam.passingMarks != null && exam.passingMarks !== 'Not provided' ? `${exam.passingMarks} Marks` : 'Not provided'}
                </div>
              </div>
            </div>

            {/* Instruction List */}
            <div style={{ marginBottom: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.875rem' }}>
                <FileText size={18} style={{ color: 'var(--primary)' }} />
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  Examination Guidelines:
                </h3>
              </div>

              <ul
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.625rem',
                  paddingLeft: '1.25rem',
                  fontSize: '0.875rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.55
                }}
              >
                {exam.instructions && exam.instructions.length > 0 ? (
                  exam.instructions.map((inst, idx) => <li key={idx}>{inst}</li>)
                ) : (
                  <>
                    <li>Total {exam.totalQuestions || 10} multiple-choice questions.</li>
                    <li>Time allocated is {exam.durationMinutes || 30} minutes.</li>
                    <li>The countdown timer starts immediately once you begin the exam.</li>
                    <li>The exam will automatically submit when the timer expires.</li>
                    <li>Review your answers before submitting.</li>
                  </>
                )}
              </ul>
            </div>

            {/* Academic Integrity Notice */}
            <div
              style={{
                backgroundColor: 'var(--warning-subtle)',
                border: '1px solid var(--warning-border)',
                borderRadius: 'var(--radius-md)',
                padding: '0.875rem 1rem',
                display: 'flex',
                gap: '0.75rem',
                marginBottom: '1.75rem'
              }}
            >
              <AlertTriangle size={18} style={{ color: 'var(--warning)', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.8125rem', color: '#92400e', lineHeight: 1.5 }}>
                <strong>Candidate Assessment Protocol:</strong> Responses are recorded securely. Do not close or refresh the browser tab during active assessment. When the allocated time reaches zero, responses are submitted automatically.
              </div>
            </div>

            {/* Status Notices OR Agreement Checkbox */}
            {!isPublished ? (
              <div
                style={{
                  backgroundColor: 'var(--surface-muted)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  fontSize: '0.85rem',
                  color: 'var(--text-secondary)'
                }}
              >
                <strong>Unpublished Examination:</strong> This examination module is currently in <em>Draft</em> status and is not yet open for candidate assessment. Please check back when faculty publishes this assessment.
              </div>
            ) : !assignment ? (
              <div
                style={{
                  backgroundColor: 'var(--danger-subtle)',
                  border: '1px solid var(--danger-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: 'var(--danger)',
                  fontSize: '0.85rem'
                }}
              >
                <AlertTriangle size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Examination Not Assigned:</strong> You have not been assigned to this examination. Access to start this assessment is restricted.
                </div>
              </div>
            ) : isCompleted ? (
              <div
                style={{
                  backgroundColor: 'var(--success-subtle)',
                  border: '1px solid var(--success-border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  color: '#065f46',
                  fontSize: '0.85rem'
                }}
              >
                <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Assessment Already Completed:</strong> You have already submitted your response sheet for this examination. Re-attempts are not permitted.
                </div>
              </div>
            ) : (
              <div style={{ marginBottom: '1.75rem' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.625rem',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                    fontWeight: 500,
                    color: 'var(--text-primary)'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    style={{ width: '16px', height: '16px', marginTop: '3px', cursor: 'pointer' }}
                  />
                  <span>
                    I have read, understood, and agreed to abide by all the examination instructions and guidelines outlined above.
                  </span>
                </label>
              </div>
            )}

            {/* Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
              <Button
                variant="secondary"
                onClick={() => navigate('/student/exams')}
              >
                Back to Available Exams
              </Button>

              <Button
                variant="primary"
                icon={ArrowRight}
                disabled={!isPublished || !assignment || isCompleted || !agreed}
                onClick={() => navigate(`/student/exam/${exam.id}`)}
              >
                {isCompleted ? 'Assessment Completed' : !assignment ? 'Not Assigned' : 'Start Examination'}
              </Button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};
