import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { ResultCard } from '../../components/exam/ResultCard';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { evaluationService } from '../../services/evaluationService';
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Award,
  HelpCircle,
  Check,
  ShieldAlert
} from 'lucide-react';

export const ResultPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  const autoSubmitted = location.state?.autoSubmitted || false;

  useEffect(() => {
    const fetchResult = async () => {
      try {
        const studentId = user?.role === 'STUDENT' ? user?.id : null;
        const data = await evaluationService.getResultById(id, studentId);
        if (user && user.role === 'STUDENT' && data.studentId !== user.id) {
          setUnauthorized(true);
          setResult(null);
        } else {
          setResult(data);
        }
      } catch (err) {
        if (err.message && err.message.includes('Unauthorized')) {
          setUnauthorized(true);
        }
        console.error('Failed to load result', err);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id, user]);

  if (loading) {
    return (
      <div className="app-layout">
        <Navbar />
        <div style={{ padding: '4rem', textAlign: 'center' }}>
          <h3>Loading examination result...</h3>
          <p style={{ color: 'var(--text-muted)' }}>Retrieving evaluation record</p>
        </div>
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="app-layout">
        <Navbar />
        <div className="container" style={{ padding: '4rem', textAlign: 'center' }}>
          <ShieldAlert size={48} style={{ color: 'var(--danger)', margin: '0 auto 1rem' }} />
          <h2>Access Denied</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            You do not have authorization to view another candidate's examination result.
          </p>
          <Button variant="primary" onClick={() => navigate('/student/results')}>
            Return to My Results
          </Button>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="app-layout">
        <Navbar />
        <div className="container" style={{ padding: '4rem', textAlign: 'center' }}>
          <h2>Result Not Found</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            We could not retrieve an evaluation record with ID: {id}
          </p>
          <Button variant="primary" onClick={() => navigate('/student')}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Navbar />
      <div className="container" style={{ maxWidth: '960px', padding: '2.5rem 1.5rem' }}>
        {/* Navigation Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
          <Link
            to="/student"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: 'var(--secondary)'
            }}
          >
            <ArrowLeft size={16} /> Back to Student Dashboard
          </Link>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Button
              variant="outline"
              size="sm"
              icon={Award}
              onClick={() => navigate('/student/results')}
            >
              All My Results
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={BookOpen}
              onClick={() => navigate('/student/exams')}
            >
              Take Another Exam
            </Button>
          </div>
        </div>

        {/* Notice if auto-submitted */}
        {autoSubmitted && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              backgroundColor: 'var(--warning-light)',
              border: '1px solid var(--warning-border)',
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              color: '#92400e',
              fontSize: '0.875rem',
              marginBottom: '1.5rem'
            }}
          >
            <AlertCircle size={20} />
            <span>
              <strong>Notice:</strong> Your examination was automatically submitted when the countdown timer expired.
            </span>
          </div>
        )}

        {/* Main Performance Result Card */}
        <div style={{ marginBottom: '2.5rem' }}>
          <ResultCard result={result} />
        </div>

        {/* Detailed Question-by-Question Review */}
        {result.questionReview && result.questionReview.length > 0 && (
          <div>
            <div style={{ marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Detailed Solution & Question Breakdown
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Review your submitted answers alongside the verified evaluation engine keys
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {result.questionReview.map((item, idx) => {
                const isCorrect = item.isCorrect;
                const isUnanswered = !item.selectedOption;

                return (
                  <div
                    key={item.questionId || idx}
                    className="card"
                    style={{
                      padding: '1.5rem',
                      borderLeft: `5px solid ${
                        isCorrect
                          ? 'var(--success)'
                          : isUnanswered
                          ? 'var(--border-dark)'
                          : 'var(--danger)'
                      }`
                    }}
                  >
                    {/* Header */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '0.75rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                          Q{idx + 1}.
                        </span>
                        <Badge
                          variant={
                            isCorrect ? 'success' : isUnanswered ? 'secondary' : 'danger'
                          }
                        >
                          {isCorrect
                            ? `Correct (+${item.marks} marks)`
                            : isUnanswered
                            ? 'Unanswered (0 marks)'
                            : 'Incorrect (0 marks)'}
                        </Badge>
                      </div>

                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Question ID: {item.questionId}
                      </div>
                    </div>

                    {/* Question text */}
                    <p
                      style={{
                        fontWeight: 600,
                        fontSize: '0.95rem',
                        color: 'var(--text-main)',
                        marginBottom: '1rem',
                        lineHeight: 1.4
                      }}
                    >
                      {item.questionText}
                    </p>

                    {/* Options status */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                      {item.options?.map((opt) => {
                        const isChosen = item.selectedOption === opt.id;
                        const isThisCorrect = item.correctOption === opt.id;

                        let border = 'var(--border)';
                        let bg = 'var(--surface)';

                        if (isThisCorrect) {
                          border = 'var(--success)';
                          bg = 'var(--success-light)';
                        } else if (isChosen && !isThisCorrect) {
                          border = 'var(--danger)';
                          bg = 'var(--danger-light)';
                        }

                        return (
                          <div
                            key={opt.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0.65rem 0.85rem',
                              borderRadius: 'var(--radius-sm)',
                              border: `1px solid ${border}`,
                              backgroundColor: bg,
                              fontSize: '0.85rem'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <strong style={{ minWidth: '20px' }}>{opt.id}.</strong>
                              <span>{opt.text}</span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 700 }}>
                              {isChosen && (
                                <span style={{ color: isThisCorrect ? 'var(--success)' : 'var(--danger)' }}>
                                  [Your Answer]
                                </span>
                              )}
                              {isThisCorrect && (
                                <span style={{ color: '#065f46', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                                  <Check size={14} /> Correct Key
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation */}
                    {item.explanation && (
                      <div
                        style={{
                          backgroundColor: 'var(--surface-alt)',
                          padding: '0.75rem 1rem',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.8rem',
                          color: 'var(--secondary)',
                          lineHeight: 1.5,
                          borderLeft: '3px solid var(--primary)'
                        }}
                      >
                        <strong>Explanation: </strong>
                        {item.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
