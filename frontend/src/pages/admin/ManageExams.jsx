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
  Eye,
  EyeOff,
  Search,
  Clock,
  Award,
  Users,
  UserPlus,
  UserX,
  CheckCircle2
} from 'lucide-react';

export const ManageExams = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Assign Students Modal State
  const [assignTarget, setAssignTarget] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = async () => {
    try {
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTogglePublish = async (id) => {
    try {
      await examService.togglePublishStatus(id);
      loadData();
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await examService.deleteExam(deleteTarget.id);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      alert('Error deleting exam: ' + err.message);
    }
  };

  // Assign student to active target exam
  const handleAssignStudent = async (studentId) => {
    if (!assignTarget) return;
    setActionLoading(true);
    try {
      await assignmentService.createAssignment(
        assignTarget.id,
        studentId,
        user?.id || 'user-admin'
      );
      const updatedAsgns = await assignmentService.getAllAssignments();
      setAssignments(updatedAsgns);
    } catch (err) {
      alert('Error assigning student: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Unassign student if still in ASSIGNED status
  const handleUnassignStudent = async (assignmentId) => {
    setActionLoading(true);
    try {
      await assignmentService.removeAssignment(assignmentId);
      const updatedAsgns = await assignmentService.getAllAssignments();
      setAssignments(updatedAsgns);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk assign all non-assigned students
  const handleAssignAll = async () => {
    if (!assignTarget) return;
    setActionLoading(true);
    try {
      const targetAsgns = assignments.filter((a) => a.exam_id === assignTarget.id);
      const assignedStudentIds = new Set(targetAsgns.map((a) => a.student_id));
      const unassignedIds = students
        .filter((s) => !assignedStudentIds.has(s.id))
        .map((s) => s.id);

      if (unassignedIds.length > 0) {
        await assignmentService.assignStudentsToExam(
          assignTarget.id,
          unassignedIds,
          user?.id || 'user-admin'
        );
        const updatedAsgns = await assignmentService.getAllAssignments();
        setAssignments(updatedAsgns);
      }
    } catch (err) {
      alert('Error in bulk assignment: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredExams = exams.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.code.toLowerCase().includes(search.toLowerCase()) ||
      e.subject.toLowerCase().includes(search.toLowerCase())
  );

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
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Manage Examinations
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                Create, configure, publish, and assign tests to candidate students
              </p>
            </div>

            <Button
              variant="primary"
              icon={PlusCircle}
              onClick={() => navigate('/admin/exams/create')}
            >
              Create New Examination
            </Button>
          </div>

          {/* Search bar */}
          <div style={{ marginBottom: '1.5rem', maxWidth: '400px' }}>
            <Input
              placeholder="Search by title, subject, or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>

          {/* Table */}
          {loading ? (
            <div>Loading exams...</div>
          ) : filteredExams.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              <p style={{ color: 'var(--text-muted)' }}>No examinations found matching your criteria.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Exam Code & Title</th>
                    <th>Subject</th>
                    <th>Duration</th>
                    <th>Enrolled Candidates</th>
                    <th>Questions</th>
                    <th>Marks</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExams.map((exam) => {
                    const examAsgns = assignments.filter((a) => a.exam_id === exam.id);
                    const completedAsgns = examAsgns.filter((a) => a.status === 'COMPLETED').length;
                    return (
                      <tr key={exam.id}>
                        <td>
                          <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{exam.title}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Code: {exam.code}</div>
                        </td>
                        <td style={{ color: 'var(--secondary)' }}>{exam.subject}</td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem' }}>
                            <Clock size={14} style={{ color: 'var(--primary)' }} />
                            {exam.durationMinutes}m
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => {
                              setAssignTarget(exam);
                              setStudentSearch('');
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
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              ({completedAsgns} completed)
                            </span>
                          </button>
                        </td>
                        <td>{exam.totalQuestions}</td>
                        <td>{exam.totalMarks}</td>
                        <td>
                          <Badge variant={exam.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                            {exam.status}
                          </Badge>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            <Button
                              variant="outline"
                              size="sm"
                              icon={Users}
                              onClick={() => {
                                setAssignTarget(exam);
                                setStudentSearch('');
                              }}
                              title="Assign students to this exam"
                            >
                              Assign
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleTogglePublish(exam.id)}
                              title={exam.status === 'PUBLISHED' ? 'Unpublish exam' : 'Publish exam'}
                            >
                              {exam.status === 'PUBLISHED' ? (
                                <EyeOff size={14} style={{ color: 'var(--warning)' }} />
                              ) : (
                                <Eye size={14} style={{ color: 'var(--success)' }} />
                              )}
                              <span style={{ fontSize: '0.75rem' }}>
                                {exam.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                              </span>
                            </Button>

                            <Button
                              variant="secondary"
                              size="sm"
                              icon={Edit}
                              onClick={() => navigate(`/admin/exams/${exam.id}`)}
                            >
                              Edit
                            </Button>

                            <Button
                              variant="danger"
                              size="sm"
                              icon={Trash2}
                              onClick={() => setDeleteTarget(exam)}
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

          {/* Assign Students Modal */}
          <Modal
            isOpen={!!assignTarget}
            onClose={() => setAssignTarget(null)}
            title={assignTarget ? `Assign Students — ${assignTarget.title}` : 'Assign Students'}
            footer={
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                <Button
                  variant="outline"
                  size="sm"
                  icon={UserPlus}
                  onClick={handleAssignAll}
                  disabled={actionLoading}
                >
                  Assign All Students
                </Button>
                <Button variant="primary" size="sm" onClick={() => setAssignTarget(null)}>
                  Done
                </Button>
              </div>
            }
          >
            {assignTarget && (
              <div>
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
                    Course Code: <strong>{assignTarget.code}</strong> • Duration: {assignTarget.durationMinutes} mins • Total Marks: {assignTarget.totalMarks}
                  </div>
                  <Badge variant={assignTarget.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                    {assignTarget.status}
                  </Badge>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <Input
                    placeholder="Search candidate by student ID, name, email, or department..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    style={{ marginBottom: 0 }}
                  />
                </div>

                <div style={{ maxHeight: '340px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {filteredStudents.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No students found matching your query.
                    </div>
                  ) : (
                    filteredStudents.map((student) => {
                      const asgn = assignments.find(
                        (a) => a.exam_id === assignTarget.id && a.student_id === student.id
                      );
                      const isCompleted = asgn?.status === 'COMPLETED';
                      const isAssigned = asgn?.status === 'ASSIGNED';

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
                              ? 'var(--success-subtle, #ecfdf5)'
                              : isAssigned
                              ? 'var(--primary-subtle, #eff6ff)'
                              : 'var(--surface)'
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>
                              {student.name}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              ID: <strong>{student.studentId || student.identifier || 'Not provided'}</strong> • {student.department || 'Not provided'} • {student.email}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {isCompleted ? (
                              <Badge variant="success">Completed</Badge>
                            ) : isAssigned ? (
                              <>
                                <Badge variant="primary">Assigned</Badge>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={UserX}
                                  onClick={() => handleUnassignStudent(asgn.id)}
                                  disabled={actionLoading}
                                  style={{ color: 'var(--danger)', padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                                >
                                  Unassign
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                icon={UserPlus}
                                onClick={() => handleAssignStudent(student.id)}
                                disabled={actionLoading}
                                style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                              >
                                Assign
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

          {/* Delete Confirmation Modal */}
          <Modal
            isOpen={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            title="Confirm Deletion"
            footer={
              <>
                <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                  Cancel
                </Button>
                <Button variant="danger" icon={Trash2} onClick={handleDelete}>
                  Delete Exam
                </Button>
              </>
            }
          >
            <p style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>
              Are you sure you want to delete <strong>{deleteTarget?.title}</strong>? This action cannot be undone and will remove the exam from student portals.
            </p>
          </Modal>
        </main>
      </div>
    </div>
  );
};
