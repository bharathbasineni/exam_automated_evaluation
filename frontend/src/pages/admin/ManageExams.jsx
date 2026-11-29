import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import { studentService } from '../../services/studentService';
import {
  PlusCircle,
  Edit,
  Trash2,
  Search,
  Clock,
  Users,
  UserPlus,
  UserX,
  CheckCircle2,
  Send,
  Archive,
  AlertCircle,
  FileQuestion,
  Lock,
  RefreshCw,
  Info
} from 'lucide-react';

export const ManageExams = () => {
  const { user, isFaculty } = useAuth();
  const navigate = useNavigate();

  const createExamPath = isFaculty ? '/faculty/exams/create' : '/admin/exams/create';
  const questionsPath = isFaculty ? '/faculty/questions' : '/admin/questions';
  const getEditPath = (id) => (isFaculty ? `/faculty/exams/${id}` : `/admin/exams/${id}`);

  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [notification, setNotification] = useState({ type: '', message: '' });

  // Confirmation Modals
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [publishTarget, setPublishTarget] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Assign Students Modal State
  const [assignTarget, setAssignTarget] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [assignModalError, setAssignModalError] = useState('');
  const [assignModalSuccess, setAssignModalSuccess] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [allExams, allAsgns, allStudents] = await Promise.all([
        examService.getAllExams(false),
        assignmentService.getAllAssignments(),
        studentService.getAllStudents()
      ]);
      setExams(allExams);
      setAssignments(allAsgns);
      setStudents(allStudents);
    } catch (err) {
      console.error('Failed to load exams and assignments', err);
      setNotification({
        type: 'danger',
        message: 'Failed to load examination records: ' + (err.message || 'Network error')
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

  // Publish Exam Action
  const handleConfirmPublish = async () => {
    if (!publishTarget) return;
    setActionLoading(true);
    setNotification({ type: '', message: '' });

    try {
      await examService.publishExam(publishTarget.id);
      setNotification({
        type: 'success',
        message: `Examination "${publishTarget.title}" was published successfully. Students can now be assigned.`
      });
      clearNotification();
      setPublishTarget(null);
      await loadData();
    } catch (err) {
      setNotification({
        type: 'danger',
        message: `Failed to publish exam: ${err.message || 'Ensure questions exist and their total marks match the exam total marks.'}`
      });
      setPublishTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  // Archive Exam Action
  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setActionLoading(true);
    setNotification({ type: '', message: '' });

    try {
      await examService.archiveExam(archiveTarget.id);
      setNotification({
        type: 'success',
        message: `Examination "${archiveTarget.title}" has been archived. Candidate sessions are concluded.`
      });
      clearNotification();
      setArchiveTarget(null);
      await loadData();
    } catch (err) {
      setNotification({
        type: 'danger',
        message: `Failed to archive exam: ${err.message}`
      });
      setArchiveTarget(null);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete Exam Action
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    setNotification({ type: '', message: '' });

    try {
      await examService.deleteExam(deleteTarget.id);
      setNotification({
        type: 'success',
        message: `Draft examination "${deleteTarget.title}" was deleted permanently.`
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

  // Assign single student to active target exam
  const handleAssignStudent = async (student) => {
    if (!assignTarget) return;
    setAssignModalError('');
    setAssignModalSuccess('');

    if (assignTarget.status !== 'PUBLISHED') {
      setAssignModalError('Cannot assign candidates. Examination must be in PUBLISHED status.');
      return;
    }

    const candidateId = student.studentId || student.identifier;
    if (!candidateId) {
      setAssignModalError('Candidate record is missing a valid student ID.');
      return;
    }

    setActionLoading(true);
    try {
      await assignmentService.createAssignment(
        assignTarget.id,
        candidateId,
        user?.id || 'faculty-user'
      );
      setAssignModalSuccess(`Candidate ${student.name} (${candidateId}) enrolled successfully.`);
      const updatedAsgns = await assignmentService.getAllAssignments();
      setAssignments(updatedAsgns);
    } catch (err) {
      setAssignModalError(`Assignment error: ${err.message || 'Failed to enroll student'}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Unassign Student attempt
  const handleUnassignStudent = async (assignmentId) => {
    setAssignModalError('');
    setAssignModalSuccess('');
    setActionLoading(true);

    try {
      await assignmentService.removeAssignment(assignmentId);
      const updatedAsgns = await assignmentService.getAllAssignments();
      setAssignments(updatedAsgns);
      setAssignModalSuccess('Student assignment removed successfully.');
    } catch (err) {
      // Backend does not support assignment deletion to preserve audit and grade records
      setAssignModalError(
        'The backend evaluation engine permanently retains student enrollments for audit and grading integrity. Unassignment is not permitted.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk assign all non-assigned students
  const handleAssignAll = async () => {
    if (!assignTarget) return;
    setAssignModalError('');
    setAssignModalSuccess('');

    if (assignTarget.status !== 'PUBLISHED') {
      setAssignModalError('Cannot assign candidates. Examination must be in PUBLISHED status.');
      return;
    }

    setActionLoading(true);
    try {
      const targetAsgns = assignments.filter((a) => Number(a.exam_id) === Number(assignTarget.id));
      const assignedIds = new Set(targetAsgns.map((a) => a.student_id));

      const unassignedStudents = students.filter((s) => {
        const sid = s.studentId || s.identifier;
        return sid && !assignedIds.has(sid);
      });

      if (unassignedStudents.length === 0) {
        setAssignModalSuccess('All eligible candidates are already assigned to this examination.');
        setActionLoading(false);
        return;
      }

      let successCount = 0;
      for (const st of unassignedStudents) {
        const sid = st.studentId || st.identifier;
        try {
          await assignmentService.createAssignment(assignTarget.id, sid, user?.id || 'faculty');
          successCount++;
        } catch (e) {
          console.warn(`Failed assigning ${sid}:`, e.message);
        }
      }

      const updatedAsgns = await assignmentService.getAllAssignments();
      setAssignments(updatedAsgns);
      setAssignModalSuccess(`Successfully assigned ${successCount} candidates to this examination.`);
    } catch (err) {
      setAssignModalError(`Bulk assignment error: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  // Safe search filter
  const filteredExams = exams.filter((e) => {
    const term = search.toLowerCase().trim();
    if (!term) return true;
    const titleMatch = (e.title || '').toLowerCase().includes(term);
    const codeMatch = (e.code || '').toLowerCase().includes(term);
    const subjMatch = (e.subject || '').toLowerCase().includes(term);
    const descMatch = (e.description || '').toLowerCase().includes(term);
    return titleMatch || codeMatch || subjMatch || descMatch;
  });

  // Filter students inside assign modal
  const filteredStudents = students.filter((s) => {
    const term = studentSearch.toLowerCase().trim();
    if (!term) return true;
    const sid = (s.studentId || s.identifier || '').toLowerCase();
    const sname = (s.name || '').toLowerCase();
    const semail = (s.email || '').toLowerCase();
    const sdept = (s.department || '').toLowerCase();
    return sname.includes(term) || sid.includes(term) || sdept.includes(term) || semail.includes(term);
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
                  Faculty Portal
                </span>
                <Badge variant="primary">Examinations</Badge>
              </div>
              <h1 className="page-title">Manage Examinations</h1>
              <p className="page-subtitle">
                Create, configure, publish, and assign tests to candidate students
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <Button
                variant="outline"
                icon={RefreshCw}
                onClick={loadData}
                disabled={loading}
                title="Refresh examinations"
              >
                Refresh
              </Button>
              <Button
                variant="primary"
                icon={PlusCircle}
                onClick={() => navigate(createExamPath)}
              >
                Create New Examination
              </Button>
            </div>
          </div>

          {/* Top Notification Banner */}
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

          {/* Search bar */}
          <div style={{ marginBottom: '1.5rem', maxWidth: '420px' }}>
            <Input
              placeholder="Search by title, description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>

          {/* Table */}
          {loading ? (
            <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading examinations from backend...
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <FileQuestion size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No examinations found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                {search ? 'No examinations matched your search query.' : 'No examinations have been created yet.'}
              </p>
              {search ? (
                <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                  Clear Search
                </Button>
              ) : (
                <Button variant="primary" icon={PlusCircle} onClick={() => navigate(createExamPath)}>
                  Create Your First Exam
                </Button>
              )}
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
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.925rem' }}>
                              {exam.title}
                            </div>
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '0.15rem 0.5rem',
                                borderRadius: '9999px',
                                textTransform: 'uppercase',
                                backgroundColor: exam.examType === 'DESCRIPTIVE' ? '#fef3c7' : exam.examType === 'HYBRID' ? '#f0fdf4' : '#e0e7ff',
                                color: exam.examType === 'DESCRIPTIVE' ? '#92400e' : exam.examType === 'HYBRID' ? '#166534' : '#3730a3',
                                border: `1px solid ${exam.examType === 'DESCRIPTIVE' ? '#fde68a' : exam.examType === 'HYBRID' ? '#bbf7d0' : '#c7d2fe'}`
                              }}
                            >
                              {exam.examType || 'MCQ'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            ID #{exam.id} {exam.description ? `• ${exam.description.slice(0, 45)}...` : ''}
                          </div>
                        </td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem' }}>
                            <Clock size={14} style={{ color: 'var(--primary)' }} />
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
                          <button
                            onClick={() => {
                              setAssignTarget(exam);
                              setStudentSearch('');
                              setAssignModalError('');
                              setAssignModalSuccess('');
                            }}
                            className="btn btn-ghost btn-sm"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              padding: '0.25rem 0.6rem',
                              backgroundColor: 'var(--surface-alt)',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--border)'
                            }}
                            title="Manage candidate assignments for this exam"
                          >
                            <Users size={14} style={{ color: 'var(--primary)' }} />
                            <span style={{ fontWeight: 700, fontSize: '0.8rem' }}>{examAsgns.length}</span>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>assigned</span>
                          </button>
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
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.4rem' }}>
                            {/* Questions Link */}
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={FileQuestion}
                              onClick={() => navigate(questionsPath)}
                              title="Go to Question Bank"
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              Questions
                            </Button>

                            {/* Assign Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Users}
                              onClick={() => {
                                setAssignTarget(exam);
                                setStudentSearch('');
                                setAssignModalError('');
                                setAssignModalSuccess('');
                              }}
                              title={isPublished ? 'Assign students' : 'Exam must be published to assign students'}
                              disabled={!isPublished}
                              style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                            >
                              Assign
                            </Button>

                            {/* Lifecycle Transitions: Publish (Draft -> Published) or Archive (Published -> Archived) */}
                            {isDraft && (
                              <Button
                                variant="outline"
                                size="sm"
                                icon={Send}
                                onClick={() => setPublishTarget(exam)}
                                title="Publish examination for candidate enrollment"
                                style={{
                                  padding: '0.3rem 0.6rem',
                                  fontSize: '0.75rem',
                                  color: '#059669',
                                  borderColor: '#a7f3d0'
                                }}
                              >
                                Publish
                              </Button>
                            )}

                            {isPublished && (
                              <Button
                                variant="outline"
                                size="sm"
                                icon={Archive}
                                onClick={() => setArchiveTarget(exam)}
                                title="Archive examination and conclude attempts"
                                style={{
                                  padding: '0.3rem 0.6rem',
                                  fontSize: '0.75rem',
                                  color: '#d97706',
                                  borderColor: '#fde68a'
                                }}
                              >
                                Archive
                              </Button>
                            )}

                            {/* Edit Button: Enabled in DRAFT, Disabled otherwise */}
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={isDraft ? Edit : Lock}
                              onClick={() => navigate(getEditPath(exam.id))}
                              title={isDraft ? 'Edit examination parameters' : 'Locked (Only DRAFT exams can be edited)'}
                              disabled={!isDraft}
                              style={{ padding: '0.3rem 0.5rem', fontSize: '0.75rem' }}
                            >
                              Edit
                            </Button>

                            {/* Delete Button: Only available for DRAFT */}
                            <Button
                              variant="danger"
                              size="sm"
                              icon={Trash2}
                              onClick={() => setDeleteTarget(exam)}
                              title={isDraft ? 'Delete draft examination' : 'Cannot delete published/archived exam'}
                              disabled={!isDraft}
                              style={{ padding: '0.3rem 0.5rem' }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* ================= ASSIGN STUDENTS MODAL ================= */}
          <Modal
            isOpen={!!assignTarget}
            onClose={() => setAssignTarget(null)}
            title={assignTarget ? `Assign Candidates — ${assignTarget.title}` : 'Assign Candidates'}
            maxWidth="680px"
            footer={
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                <Button
                  variant="outline"
                  size="sm"
                  icon={UserPlus}
                  onClick={handleAssignAll}
                  disabled={actionLoading || assignTarget?.status !== 'PUBLISHED'}
                >
                  Assign All Eligible Students
                </Button>
                <Button variant="primary" size="sm" onClick={() => setAssignTarget(null)}>
                  Close
                </Button>
              </div>
            }
          >
            {assignTarget && (
              <div>
                {/* Exam Meta Banner */}
                <div
                  style={{
                    backgroundColor: 'var(--surface-alt)',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    marginBottom: '1rem',
                    fontSize: '0.8125rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    Exam ID: <strong>#{assignTarget.id}</strong> • Duration: {assignTarget.durationMinutes} mins • Total Marks: {assignTarget.totalMarks}
                  </div>
                  <Badge variant={assignTarget.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                    {assignTarget.status}
                  </Badge>
                </div>

                {assignTarget.status !== 'PUBLISHED' && (
                  <div
                    style={{
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fef3c7',
                      color: '#92400e',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '1rem',
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <Info size={16} />
                    <span>
                      This examination is currently in <strong>{assignTarget.status}</strong> mode. The backend evaluation engine requires examinations to be PUBLISHED before candidates can be enrolled.
                    </span>
                  </div>
                )}

                {assignModalError && (
                  <div
                    style={{
                      backgroundColor: '#fee2e2',
                      border: '1px solid #fecaca',
                      color: '#991b1b',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '1rem',
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <AlertCircle size={16} />
                    <span>{assignModalError}</span>
                  </div>
                )}

                {assignModalSuccess && (
                  <div
                    style={{
                      backgroundColor: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      color: '#065f46',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      marginBottom: '1rem',
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <CheckCircle2 size={16} />
                    <span>{assignModalSuccess}</span>
                  </div>
                )}

                {/* Candidate Search Input */}
                <div style={{ marginBottom: '1rem' }}>
                  <Input
                    placeholder="Filter candidates by student ID (EE-STU-...), name, or email..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    style={{ marginBottom: 0 }}
                  />
                </div>

                {/* Candidate List */}
                <div style={{ maxHeight: '340px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {filteredStudents.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      No candidate students found matching your search.
                    </div>
                  ) : (
                    filteredStudents.map((student) => {
                      const candidateId = student.studentId || student.identifier;
                      const asgn = assignments.find(
                        (a) => Number(a.exam_id) === Number(assignTarget.id) && a.student_id === candidateId
                      );
                      const isCompleted = asgn?.status === 'COMPLETED';
                      const isAssigned = !!asgn;

                      return (
                        <div
                          key={student.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0.65rem 0.85rem',
                            borderRadius: 'var(--radius-md)',
                            border: '1px solid var(--border)',
                            backgroundColor: isCompleted
                              ? '#ecfdf5'
                              : isAssigned
                              ? '#eff6ff'
                              : 'var(--surface)'
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-main)' }}>
                              {student.name}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Student ID: <strong style={{ color: 'var(--primary)' }}>{candidateId}</strong> • {student.department || 'General'} • {student.email}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {isCompleted ? (
                              <Badge variant="success">Completed</Badge>
                            ) : isAssigned ? (
                              <>
                                <Badge variant="primary">Enrolled</Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={UserX}
                                  onClick={() => handleUnassignStudent(asgn.id)}
                                  disabled={actionLoading}
                                  style={{ color: 'var(--danger)', padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                                  title="Unassign candidate"
                                >
                                  Unassign
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                icon={UserPlus}
                                onClick={() => handleAssignStudent(student)}
                                disabled={actionLoading || assignTarget.status !== 'PUBLISHED'}
                                style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                              >
                                Enroll
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </Modal>

          {/* ================= PUBLISH CONFIRMATION MODAL ================= */}
          <Modal
            isOpen={!!publishTarget}
            onClose={() => setPublishTarget(null)}
            title="Publish Examination"
            footer={
              <>
                <Button variant="secondary" onClick={() => setPublishTarget(null)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  icon={Send}
                  onClick={handleConfirmPublish}
                  loading={actionLoading}
                  style={{ backgroundColor: '#059669', borderColor: '#059669' }}
                >
                  Publish Now
                </Button>
              </>
            }
          >
            <div style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-main)' }}>
              <p style={{ marginBottom: '1rem' }}>
                You are about to publish <strong>{publishTarget?.title}</strong>.
              </p>
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: '1rem',
                  fontSize: '0.85rem',
                  marginBottom: '1rem'
                }}
              >
                <div><strong>Total Marks Target:</strong> {publishTarget?.totalMarks}</div>
                <div><strong>Current Questions:</strong> {publishTarget?.totalQuestions || 0}</div>
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <strong>Important Backend Validation:</strong> The backend requires at least one question in the question bank, and the sum of all question marks must exactly equal <strong>{publishTarget?.totalMarks}</strong>. Once published, the exam is locked and cannot be edited.
              </p>
            </div>
          </Modal>

          {/* ================= ARCHIVE CONFIRMATION MODAL ================= */}
          <Modal
            isOpen={!!archiveTarget}
            onClose={() => setArchiveTarget(null)}
            title="Archive Examination"
            footer={
              <>
                <Button variant="secondary" onClick={() => setArchiveTarget(null)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  icon={Archive}
                  onClick={handleConfirmArchive}
                  loading={actionLoading}
                  style={{ backgroundColor: '#d97706', borderColor: '#d97706' }}
                >
                  Archive Exam
                </Button>
              </>
            }
          >
            <div style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-main)' }}>
              <p style={{ marginBottom: '1rem' }}>
                Are you sure you want to archive <strong>{archiveTarget?.title}</strong>?
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Archiving closes candidate access to this examination. Students will no longer be able to start or submit attempts. This transition cannot be reverted to DRAFT or PUBLISHED.
              </p>
            </div>
          </Modal>

          {/* ================= DELETE CONFIRMATION MODAL ================= */}
          <Modal
            isOpen={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            title="Confirm Deletion"
            footer={
              <>
                <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={actionLoading}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  icon={Trash2}
                  onClick={handleConfirmDelete}
                  loading={actionLoading}
                >
                  Delete Draft Exam
                </Button>
              </>
            }
          >
            <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: 1.6 }}>
              Are you sure you want to delete draft examination <strong>{deleteTarget?.title}</strong>?
              This will remove the draft and any draft questions permanently.
            </p>
          </Modal>
        </main>
      </div>
    </div>
  );
};
