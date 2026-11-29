import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import {
  BookOpen,
  Search,
  Clock,
  Users,
  Eye,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Lock,
  Layers,
  FileQuestion,
  Info
} from 'lucide-react';

export const AdminExams = () => {
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Modals
  const [inspectExam, setInspectExam] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [allExams, allAsgns] = await Promise.all([
        examService.getAllExams(false),
        assignmentService.getAllAssignments()
      ]);
      setExams(allExams);
      setAssignments(allAsgns);
    } catch (err) {
      console.error('Failed to load exams', err);
      setNotification({
        type: 'danger',
        message: 'Failed to load examinations from API Gateway: ' + (err.message || 'Network error')
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const clearNotification = () => {
    setTimeout(() => {
      setNotification({ type: '', message: '' });
    }, 5000);
  };

  const handleDeleteDraft = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await examService.deleteExam(deleteTarget.id);
      setNotification({
        type: 'success',
        message: `Draft examination #${deleteTarget.id} ("${deleteTarget.title}") was deleted.`
      });
      clearNotification();
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setNotification({
        type: 'danger',
        message: `Failed to delete exam: ${err.message}`
      });
      setDeleteTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredExams = exams.filter((e) => {
    const term = search.toLowerCase().trim();
    const titleMatch = (e.title || '').toLowerCase().includes(term);
    const descMatch = (e.description || '').toLowerCase().includes(term);
    const idMatch = String(e.id).includes(term);
    const matchesSearch = !term || titleMatch || descMatch || idMatch;

    const matchesStatus = statusFilter === 'ALL' || e.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPublished = exams.filter((e) => e.status === 'PUBLISHED').length;
  const totalDraft = exams.filter((e) => e.status === 'DRAFT').length;
  const totalArchived = exams.filter((e) => e.status === 'ARCHIVED').length;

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
                <Badge variant="primary">Exam Monitoring</Badge>
              </div>
              <h1 className="page-title">Platform Examination Catalog</h1>
              <p className="page-subtitle">
                Centralized oversight of all academic test sets, question counts, and enrollment telemetry
              </p>
            </div>

            <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading}>
              Refresh Catalog
            </Button>
          </div>

          {/* Notification Banner */}
          {notification.message && (
            <div
              style={{
                padding: '0.875rem 1.25rem',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                backgroundColor: notification.type === 'success' ? '#ecfdf5' : '#fee2e2',
                color: notification.type === 'success' ? '#065f46' : '#991b1b',
                border: `1px solid ${notification.type === 'success' ? '#a7f3d0' : '#fecaca'}`
              }}
            >
              {notification.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
              <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{notification.message}</span>
            </div>
          )}

          {/* KPI Summary Cards */}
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
                Total Registered Examinations
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {loading ? '...' : exams.length}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Published (Active)
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#059669' }}>
                {loading ? '...' : totalPublished}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Draft (Under Authoring)
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                {loading ? '...' : totalDraft}
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Archived (Concluded)
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 800, color: '#d97706' }}>
                {loading ? '...' : totalArchived}
              </div>
            </div>
          </div>

          {/* Search & Filters */}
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
                  placeholder="Filter by title, description, or ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.25rem', width: '100%', marginBottom: 0 }}
                />
              </div>

              {/* Status Filter Buttons */}
              <div style={{ display: 'flex', gap: '0.35rem', backgroundColor: 'var(--surface-alt)', padding: '0.25rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                {['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map((st) => (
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
              Showing <strong>{filteredExams.length}</strong> of <strong>{exams.length}</strong> examinations
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading examination catalog from Exam Service (:8082)...
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <BookOpen size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No examinations found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                No examinations matched your active filter criteria.
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Exam Details</th>
                    <th>Duration</th>
                    <th>Questions</th>
                    <th>Total Marks</th>
                    <th>Enrolled Candidates</th>
                    <th>Status</th>
                    <th>Author / ID</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.map((exam) => {
                    const examAsgns = assignments.filter((a) => Number(a.exam_id) === Number(exam.id));
                    const isDraft = exam.status === 'DRAFT';
                    const isPublished = exam.status === 'PUBLISHED';
                    const isArchived = exam.status === 'ARCHIVED';

                    return (
                      <tr key={exam.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.925rem' }}>
                            {exam.title}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {exam.description || 'No description provided'}
                          </div>
                        </td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem' }}>
                            <Clock size={13} style={{ color: 'var(--primary)' }} />
                            {exam.durationMinutes}m
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600 }}>{exam.totalQuestions || 0}</span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 600 }}>{exam.totalMarks}</span>
                        </td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem' }}>
                            <Users size={13} style={{ color: 'var(--text-muted)' }} />
                            <strong>{examAsgns.length}</strong>
                          </span>
                        </td>
                        <td>
                          <Badge
                            variant={
                              isPublished ? 'success' : isDraft ? 'secondary' : 'warning'
                            }
                          >
                            {exam.status}
                          </Badge>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {exam.createdByUserId ? `User #${exam.createdByUserId}` : `Exam #${exam.id}`}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem' }}>
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Eye}
                              onClick={() => setInspectExam(exam)}
                              style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              Inspect
                            </Button>

                            {isDraft && (
                              <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => setDeleteTarget(exam)}
                                title="Delete draft test"
                                style={{ padding: '0.25rem 0.5rem' }}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Inspect Exam Modal */}
          <Modal
            isOpen={!!inspectExam}
            onClose={() => setInspectExam(null)}
            title={inspectExam ? `Exam Telemetry — ${inspectExam.title}` : 'Examination Details'}
            maxWidth="640px"
          >
            {inspectExam && (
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
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Exam Primary ID</span>
                    <strong>#{inspectExam.id}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Lifecycle Status</span>
                    <Badge variant={inspectExam.status === 'PUBLISHED' ? 'success' : inspectExam.status === 'DRAFT' ? 'secondary' : 'warning'}>
                      {inspectExam.status}
                    </Badge>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Time Limit</span>
                    <strong>{inspectExam.durationMinutes} Minutes</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Total Marks</span>
                    <strong>{inspectExam.totalMarks} Marks</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Registered Questions</span>
                    <strong>{inspectExam.totalQuestions || 0} Questions</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>Enrolled Cohort</span>
                    <strong>{assignments.filter((a) => Number(a.exam_id) === Number(inspectExam.id)).length} Candidates</strong>
                  </div>
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.35rem' }}>Description & Scope</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                    {inspectExam.description || 'No detailed syllabus or scope description provided.'}
                  </p>
                </div>

                <div style={{ backgroundColor: '#f8fafc', padding: '0.875rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <Info size={14} style={{ display: 'inline', marginRight: '0.35rem', verticalAlign: 'text-bottom' }} />
                  <strong>Administrative Scope:</strong> Full exam authoring, question authoring, and candidate enrollment operations are executed by Faculty Educators. The Administrator monitors overall test availability and integrity.
                </div>
              </div>
            )}
          </Modal>

          {/* Delete Draft Modal */}
          <Modal
            isOpen={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            title="Confirm Draft Removal"
            footer={
              <>
                <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button variant="danger" icon={Trash2} onClick={handleDeleteDraft} loading={actionLoading}>
                  Delete Draft
                </Button>
              </>
            }
          >
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6 }}>
              Are you sure you want to remove draft examination <strong>{deleteTarget?.title}</strong> (ID #{deleteTarget?.id}) from the platform?
              This operation removes the draft and cannot be undone.
            </p>
          </Modal>
        </main>
      </div>
    </div>
  );
};
