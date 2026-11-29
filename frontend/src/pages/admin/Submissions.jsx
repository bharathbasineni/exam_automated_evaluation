import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { submissionService } from '../../services/submissionService';
import { evaluationService } from '../../services/evaluationService';
import {
  FileCheck2,
  ArrowRight,
  Search,
  Clock,
  RefreshCw,
  Eye,
  Info,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Award
} from 'lucide-react';

export const Submissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Inspection Modal State
  const [inspectTarget, setInspectTarget] = useState(null);
  const [inspectDetails, setInspectDetails] = useState(null);
  const [inspectEvaluation, setInspectEvaluation] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadSubmissions = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await submissionService.getAllSubmissions();
      setSubmissions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load submissions', err);
      setError('Failed to load candidate submissions: ' + (err.message || 'Network error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const handleInspect = async (sub) => {
    setInspectTarget(sub);
    setInspectDetails(null);
    setInspectEvaluation(null);
    setLoadingDetails(true);

    try {
      const [details, evaluation] = await Promise.allSettled([
        submissionService.getSubmissionById(sub.id),
        evaluationService.getEvaluationBySubmission(sub.id)
      ]);

      if (details.status === 'fulfilled') {
        setInspectDetails(details.value);
      }
      if (evaluation.status === 'fulfilled') {
        setInspectEvaluation(evaluation.value);
      }
    } catch (err) {
      console.warn('Failed to load inspection details:', err);
    } finally {
      setLoadingDetails(false);
    }
  };

  const filtered = submissions.filter((s) => {
    const term = search.toLowerCase().trim();
    const nameMatch = (s.studentName || '').toLowerCase().includes(term);
    const rollMatch = (s.studentRoll || s.studentId || '').toLowerCase().includes(term);
    const examMatch = (s.examTitle || '').toLowerCase().includes(term);
    const idMatch = String(s.id).includes(term);

    const matchesSearch = !term || nameMatch || rollMatch || examMatch || idMatch;
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalEvaluated = submissions.filter((s) => s.status === 'EVALUATED').length;
  const totalSubmitted = submissions.filter((s) => s.status === 'SUBMITTED').length;
  const totalInProgress = submissions.filter((s) => s.status === 'IN_PROGRESS' || s.status === 'STARTED').length;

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
                  Administration Console
                </span>
                <Badge variant="primary">Submission Audit</Badge>
              </div>
              <h1 className="page-title">Candidate Test Submissions</h1>
              <p className="page-subtitle">
                Real-time audit log of examination sessions, answers captured, and automated grading states
              </p>
            </div>

            <Button variant="outline" icon={RefreshCw} onClick={loadSubmissions} disabled={loading}>
              Refresh Submissions
            </Button>
          </div>

          {/* Architecture Note */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '0.875rem 1.25rem',
              marginBottom: '1.75rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.75rem',
              fontSize: '0.8125rem',
              color: 'var(--text-muted)'
            }}
          >
            <Info size={16} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--text-main)' }}>Microservice Architecture Specification:</strong>{' '}
              The Submission Service (:8083) manages test sessions and question responses, while the Evaluation Service (:8084) computes automated scores. Platform-wide submissions are dynamically aggregated across registered examinations via API Gateway endpoints.
            </div>
          </div>

          {/* KPI Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2rem'
            }}
          >
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Total Recorded Submissions
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {loading ? '...' : submissions.length}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Evaluated by Engine
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#059669' }}>
                {loading ? '...' : totalEvaluated}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Pending Evaluation
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#d97706' }}>
                {loading ? '...' : totalSubmitted}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Active / In-Progress Sessions
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--primary)' }}>
                {loading ? '...' : totalInProgress}
              </div>
            </div>
          </div>

          {/* Filters Card */}
          <div
            className="card"
            style={{
              padding: '1.25rem',
              marginBottom: '1.75rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem'
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
              <div style={{ position: 'relative', minWidth: '260px', flex: 1, maxWidth: '400px' }}>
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
                  placeholder="Filter by candidate ID, exam, or submission ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.25rem', width: '100%', marginBottom: 0 }}
                />
              </div>

              {/* Status Tabs */}
              <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: 'var(--surface-alt)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                {['ALL', 'EVALUATED', 'SUBMITTED', 'IN_PROGRESS'].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    style={{
                      border: 'none',
                      backgroundColor: statusFilter === st ? 'var(--primary)' : 'transparent',
                      color: statusFilter === st ? '#ffffff' : 'var(--text-muted)',
                      padding: '0.3rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {st === 'ALL' ? 'All Statuses' : st}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flexShrink: 0 }}>
              Showing <strong>{filtered.length}</strong> of <strong>{submissions.length}</strong> submissions
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading submission logs across examinations...
            </div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <FileCheck2 size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No submissions found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                No student submissions matched your current query or filter criteria.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Submission ID</th>
                    <th>Candidate ID</th>
                    <th>Exam Title</th>
                    <th>Score / Total</th>
                    <th>Percentage</th>
                    <th>Lifecycle Status</th>
                    <th>Timestamp</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sub) => {
                    const isEvaluated = sub.status === 'EVALUATED';
                    const hasScore = sub.score !== null && sub.score !== undefined;
                    const pct = hasScore && sub.totalMarks ? ((Number(sub.score) / Number(sub.totalMarks)) * 100).toFixed(1) : (sub.percentage !== undefined ? sub.percentage : null);

                    return (
                      <tr key={sub.id}>
                        <td>
                          <code style={{ fontSize: '0.825rem', padding: '0.2rem 0.45rem', backgroundColor: 'var(--surface-alt)', borderRadius: 'var(--radius-sm)' }}>
                            #{sub.id}
                          </code>
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                          {sub.studentRoll || sub.studentId}
                        </td>
                        <td style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>
                          {sub.examTitle || `Exam #${sub.examId}`}
                        </td>
                        <td style={{ fontWeight: 700 }}>
                          {hasScore ? (
                            <span>{sub.score} / {sub.totalMarks}</span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Pending</span>
                          )}
                        </td>
                        <td>
                          {pct !== null ? (
                            <span style={{ fontWeight: 800, color: Number(pct) >= 50 ? '#059669' : '#dc2626' }}>
                              {pct}%
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                        <td>
                          <Badge
                            variant={
                              isEvaluated ? 'success' : sub.status === 'SUBMITTED' ? 'warning' : 'primary'
                            }
                          >
                            {sub.status || 'STARTED'}
                          </Badge>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : 'Recent'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Eye}
                              onClick={() => handleInspect(sub)}
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              Inspect
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Inspect Submission Details Modal */}
          <Modal
            isOpen={!!inspectTarget}
            onClose={() => setInspectTarget(null)}
            title={inspectTarget ? `Submission #${inspectTarget.id} — Audit Log` : 'Submission Audit'}
            maxWidth="660px"
          >
            {inspectTarget && (
              <div>
                {/* Meta Summary */}
                <div
                  style={{
                    backgroundColor: 'var(--surface-alt)',
                    padding: '1.25rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    marginBottom: '1.25rem',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Submission ID</span>
                    <code>#{inspectTarget.id}</code>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Candidate ID</span>
                    <strong>{inspectTarget.studentRoll || inspectTarget.studentId}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Target Examination</span>
                    <strong>{inspectTarget.examTitle || `Exam #${inspectTarget.examId}`}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Engine Lifecycle Status</span>
                    <Badge variant={inspectTarget.status === 'EVALUATED' ? 'success' : inspectTarget.status === 'SUBMITTED' ? 'warning' : 'primary'}>
                      {inspectTarget.status}
                    </Badge>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Score Awarded</span>
                    <strong style={{ fontSize: '1rem', color: '#065f46' }}>
                      {inspectTarget.score !== null ? `${inspectTarget.score} / ${inspectTarget.totalMarks}` : 'Pending Grading'}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Submission Time</span>
                    <span style={{ fontSize: '0.85rem' }}>
                      {inspectTarget.submittedAt ? new Date(inspectTarget.submittedAt).toLocaleString() : 'Recorded'}
                    </span>
                  </div>
                </div>

                {loadingDetails ? (
                  <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                    Loading submission payload and evaluation details from microservices...
                  </div>
                ) : (
                  <div>
                    {/* Evaluation Details */}
                    {inspectEvaluation ? (
                      <div
                        style={{
                          backgroundColor: '#ecfdf5',
                          border: '1px solid #a7f3d0',
                          borderRadius: 'var(--radius-md)',
                          padding: '1rem',
                          marginBottom: '1rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: '#065f46', fontWeight: 700 }}>
                          <CheckCircle2 size={16} /> Evaluation Service Scorecard
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#065f46', display: 'flex', justifyContent: 'space-between' }}>
                          <span>Evaluation Record #{inspectEvaluation.id}</span>
                          <span>Evaluated: {inspectEvaluation.evaluatedAt ? new Date(inspectEvaluation.evaluatedAt).toLocaleTimeString() : 'Completed'}</span>
                        </div>
                        <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', fontWeight: 800, color: '#065f46' }}>
                          Final Calculated Grade: {inspectEvaluation.score} / {inspectEvaluation.totalMarks} ({inspectEvaluation.percentage}%)
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          backgroundColor: '#fffbeb',
                          border: '1px solid #fef3c7',
                          padding: '0.875rem',
                          borderRadius: 'var(--radius-md)',
                          color: '#92400e',
                          fontSize: '0.85rem',
                          marginBottom: '1rem'
                        }}
                      >
                        <Info size={14} style={{ display: 'inline', marginRight: '0.35rem' }} />
                        Evaluation record is not yet generated or finalized for this submission session.
                      </div>
                    )}

                    {/* Answers Payload Audit */}
                    {inspectDetails?.answers && Array.isArray(inspectDetails.answers) && (
                      <div>
                        <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                          Answers Payload ({inspectDetails.answers.length} recorded answers)
                        </h4>
                        <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                          {inspectDetails.answers.map((ans, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: '0.5rem 0.75rem',
                                borderRadius: 'var(--radius-sm)',
                                border: '1px solid var(--border)',
                                backgroundColor: 'var(--surface)',
                                fontSize: '0.8rem',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                              }}
                            >
                              <span>Question #{ans.questionId}</span>
                              <code>Selected Option: {ans.selectedOption || 'None'}</code>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Modal>
        </main>
      </div>
    </div>
  );
};
