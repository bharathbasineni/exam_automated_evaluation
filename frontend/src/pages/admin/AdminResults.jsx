import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { DashboardCard } from '../../components/exam/DashboardCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { evaluationService } from '../../services/evaluationService';
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Search,
  RefreshCw,
  Eye,
  Info,
  Award,
  AlertCircle
} from 'lucide-react';

export const AdminResults = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Inspection Modal State
  const [inspectTarget, setInspectTarget] = useState(null);

  const fetchResults = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await evaluationService.getAllResults();
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load admin results', err);
      setError('Failed to fetch evaluation analytics from Evaluation Service: ' + (err.message || 'Network error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, []);

  const total = results.length;
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = total - passed;
  const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : 0;
  const avgPct = total > 0
    ? (results.reduce((acc, r) => acc + (Number(r.percentage) || 0), 0) / total).toFixed(1)
    : 0;

  const filtered = results.filter((res) => {
    const term = search.toLowerCase().trim();
    const nameMatch = (res.studentName || '').toLowerCase().includes(term);
    const rollMatch = (res.studentRoll || res.studentId || '').toLowerCase().includes(term);
    const examMatch = (res.examTitle || '').toLowerCase().includes(term);
    const idMatch = String(res.id).includes(term);

    const matchesSearch = !term || nameMatch || rollMatch || examMatch || idMatch;
    const matchesStatus = statusFilter === 'ALL' || res.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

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
                <Badge variant="primary">Analytics & Results</Badge>
              </div>
              <h1 className="page-title">Evaluation Engine Analytics & Results</h1>
              <p className="page-subtitle">
                Consolidated academic performance records scored by the automated evaluation microservice (:8084)
              </p>
            </div>

            <Button variant="outline" icon={RefreshCw} onClick={fetchResults} disabled={loading}>
              Refresh Results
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
              <strong style={{ color: 'var(--text-main)' }}>Automated Evaluation Service Pipeline:</strong>{' '}
              Scores and clearances are computed objectively using answer keys stored in the Exam Service and response payloads from the Submission Service. Metrics reflect verified evaluation entities.
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div
              style={{
                backgroundColor: '#fee2e2',
                border: '1px solid #fecaca',
                color: '#991b1b',
                padding: '0.875rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontSize: '0.875rem'
              }}
            >
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {/* Analytics KPI Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2.5rem'
            }}
          >
            <DashboardCard
              title="Graded Examinations"
              value={total}
              subtitle="Automated submissions scored"
              icon={BarChart3}
              color="primary"
            />
            <DashboardCard
              title="Batch Pass Rate"
              value={`${passRate}%`}
              subtitle={`${passed} Cleared, ${failed} Needs Improvement`}
              icon={TrendingUp}
              color="success"
            />
            <DashboardCard
              title="Mean Percentage"
              value={`${avgPct}%`}
              subtitle="Platform average score"
              icon={Award}
              color="warning"
            />
            <DashboardCard
              title="Passed Candidates"
              value={passed}
              subtitle="Satisfied passing criteria"
              icon={CheckCircle2}
              color="success"
            />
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
                  placeholder="Filter by candidate ID, roll no, or exam..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.25rem', width: '100%', marginBottom: 0 }}
                />
              </div>

              {/* Status Tabs */}
              <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: 'var(--surface-alt)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                {['ALL', 'PASSED', 'FAILED'].map((st) => (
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
                    {st === 'ALL' ? 'All Outcomes' : st}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flexShrink: 0 }}>
              Showing <strong>{filtered.length}</strong> of <strong>{results.length}</strong> evaluation records
            </div>
          </div>

          {/* Results Table */}
          {loading ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading evaluation records from Evaluation Service...
            </div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <Award size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No evaluation records found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                No graded evaluations matched your search or filter settings.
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
                    <th>Candidate</th>
                    <th>Candidate ID</th>
                    <th>Exam Title</th>
                    <th>Score Awarded</th>
                    <th>Percentage</th>
                    <th>Evaluation Status</th>
                    <th>Date Evaluated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((res) => {
                    const isPassed = res.status === 'PASSED';
                    return (
                      <tr key={res.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.9rem' }}>
                            {res.studentName}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Evaluation #{res.id}
                          </div>
                        </td>
                        <td>
                          <code style={{ fontSize: '0.825rem', padding: '0.2rem 0.45rem', backgroundColor: 'var(--surface-alt)', borderRadius: 'var(--radius-sm)' }}>
                            {res.studentRoll || res.studentId}
                          </code>
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {res.examTitle}
                        </td>
                        <td style={{ fontWeight: 700 }}>
                          {res.scoreObtained} / {res.maxScore}
                        </td>
                        <td>
                          <span style={{ fontWeight: 800, color: isPassed ? '#059669' : '#dc2626' }}>
                            {res.percentage}%
                          </span>
                        </td>
                        <td>
                          <Badge variant={isPassed ? 'success' : 'danger'}>
                            {res.status}
                          </Badge>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {res.completedAt ? new Date(res.completedAt).toLocaleDateString() : 'Recent'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Eye}
                              onClick={() => setInspectTarget(res)}
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              Inspect
                            </Button>
                            {res.examId && (res.studentId || res.studentRoll) && (
                              <Link
                                to={`/faculty/grading-studio/${res.examId}/${res.studentId || res.studentRoll}`}
                                className="btn btn-outline btn-sm"
                                style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--primary)' }}
                                title="Open in Descriptive Grading Studio"
                              >
                                Studio
                              </Link>
                            )}
                            <Link
                              to={`/student/result/${res.id}`}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                            >
                              Full View <ArrowRight size={12} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Inspect Modal */}
          <Modal
            isOpen={!!inspectTarget}
            onClose={() => setInspectTarget(null)}
            title={inspectTarget ? `Evaluation Details — ${inspectTarget.studentRoll || inspectTarget.studentId}` : 'Evaluation Details'}
            maxWidth="640px"
          >
            {inspectTarget && (
              <div>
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
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Candidate ID</span>
                    <strong>{inspectTarget.studentRoll || inspectTarget.studentId}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Examination</span>
                    <strong>{inspectTarget.examTitle}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Score Obtained</span>
                    <strong style={{ fontSize: '1rem', color: inspectTarget.status === 'PASSED' ? '#059669' : '#dc2626' }}>
                      {inspectTarget.scoreObtained} / {inspectTarget.maxScore} ({inspectTarget.percentage}%)
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Outcome Status</span>
                    <Badge variant={inspectTarget.status === 'PASSED' ? 'success' : 'danger'}>
                      {inspectTarget.status}
                    </Badge>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Correct Answers</span>
                    <strong>{inspectTarget.correctCount} Questions</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Incorrect Answers</span>
                    <strong>{inspectTarget.incorrectCount} Questions</strong>
                  </div>
                </div>

                {inspectTarget.questionReview && inspectTarget.questionReview.length > 0 && (
                  <div>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                      Question Breakdown
                    </h4>
                    <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {inspectTarget.questionReview.map((qr, idx) => (
                        <div
                          key={idx}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border)',
                            backgroundColor: qr.isCorrect ? '#ecfdf5' : '#fef2f2',
                            fontSize: '0.8rem',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                          }}
                        >
                          <span>Question #{qr.questionId}</span>
                          <span>
                            Selected: <strong>{qr.selectedOption || 'None'}</strong> • Correct: <strong>{qr.correctOption}</strong> • Awarded: <strong>{qr.marks} Marks</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
                  <Link
                    to={`/student/result/${inspectTarget.id}`}
                    className="btn btn-primary btn-sm"
                  >
                    Open Complete Performance Review
                  </Link>
                </div>
              </div>
            )}
          </Modal>
        </main>
      </div>
    </div>
  );
};
