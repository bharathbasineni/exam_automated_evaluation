import React, { useState, useEffect } from 'react';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { Modal } from '../../components/common/Modal';
import { studentService } from '../../services/studentService';
import { assignmentService } from '../../services/assignmentService';
import {
  Users,
  Search,
  BookOpen,
  Eye,
  GraduationCap,
  Building,
  Mail,
  ShieldCheck,
  Calendar,
  Award,
  CheckCircle2,
  Clock
} from 'lucide-react';

export const Students = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');

  // Details Modal State
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [studentAssignments, setStudentAssignments] = useState([]);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const data = await studentService.getAllStudents();
      setStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load student directory', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleOpenDetails = async (student) => {
    setSelectedStudent(student);
    setIsDetailsOpen(true);
    setLoadingAssignments(true);
    try {
      const assignments = await assignmentService.getStudentAssignments(student.id);
      setStudentAssignments(Array.isArray(assignments) ? assignments : []);
    } catch (err) {
      console.error('Failed to load student assignments', err);
      setStudentAssignments([]);
    } finally {
      setLoadingAssignments(false);
    }
  };

  // Derive unique departments from existing student records
  const uniqueDepartments = Array.from(
    new Set(
      students
        .map((s) => s.department)
        .filter((d) => d && d !== 'Not provided')
    )
  ).sort();

  // Search against student ID, name, email, department (case-insensitive partial match)
  const filteredStudents = students.filter((s) => {
    const term = search.toLowerCase().trim();
    const sid = (s.studentId || s.identifier || '').toLowerCase();
    const sname = (s.name || '').toLowerCase();
    const semail = (s.email || '').toLowerCase();
    const sdept = (s.department || '').toLowerCase();

    const matchesSearch =
      !term ||
      sid.includes(term) ||
      sname.includes(term) ||
      semail.includes(term) ||
      sdept.includes(term);

    const matchesDept =
      departmentFilter === 'ALL' || s.department === departmentFilter;

    return matchesSearch && matchesDept;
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
                <Badge variant="primary">Student Directory</Badge>
              </div>
              <h1 className="page-title">
                Students
              </h1>
              <p className="page-subtitle">
                View and manage registered student accounts
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2rem'
            }}
          >
            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Total Registered Students
                  </div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {loading ? '...' : students.length}
                  </div>
                </div>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--primary-subtle)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Users size={20} />
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Active Candidate Accounts
                  </div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--success)' }}>
                    {loading ? '...' : students.length}
                  </div>
                </div>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--success-subtle)',
                    color: 'var(--success)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <ShieldCheck size={20} />
                </div>
              </div>
            </div>

            <div className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                    Academic Departments
                  </div>
                  <div style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {loading ? '...' : uniqueDepartments.length || 1}
                  </div>
                </div>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--surface-muted)',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Building size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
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
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1rem', flex: 1 }}>
              {/* Search Box */}
              <div style={{ position: 'relative', flex: 1, minWidth: '280px', maxWidth: '440px' }}>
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
                  placeholder="Search by student ID, name, email, or department..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '2.25rem', width: '100%' }}
                />
              </div>

              {/* Department Filter */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '220px' }}>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="form-select"
                  style={{ width: '100%' }}
                >
                  <option value="ALL">All Departments</option>
                  {uniqueDepartments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {(search || departmentFilter !== 'ALL') && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setDepartmentFilter('ALL');
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', flexShrink: 0 }}>
              Showing <strong>{filteredStudents.length}</strong> of <strong>{students.length}</strong> students
            </div>
          </div>

          {/* Student Table */}
          {loading ? (
            <div style={{ padding: '3.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading student directory records...
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <Users size={44} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                No students found
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', maxWidth: '420px', margin: '0 auto 1.5rem' }}>
                {search || departmentFilter !== 'ALL'
                  ? 'No registered student accounts matched your active search query or filter.'
                  : 'There are currently no registered student accounts in the directory.'}
              </p>
              {(search || departmentFilter !== 'ALL') && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch('');
                    setDepartmentFilter('ALL');
                  }}
                >
                  Clear Search Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Department</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => {
                    const studentIdDisplay = s.studentId || s.identifier || 'Not provided';
                    const initials = s.name
                      ? s.name
                          .split(' ')
                          .filter(Boolean)
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'ST';

                    return (
                      <tr key={s.id}>
                        <td>
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              fontSize: '0.8125rem',
                              backgroundColor: 'var(--surface-muted)',
                              padding: '0.2rem 0.5rem',
                              borderRadius: 'var(--radius-sm)',
                              color: 'var(--text-primary)'
                            }}
                          >
                            {studentIdDisplay}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--primary-subtle)',
                                color: 'var(--primary)',
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}
                            >
                              {initials}
                            </div>
                            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {s.name}
                            </span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {s.email}
                        </td>
                        <td>
                          <span style={{ color: s.department === 'Not provided' ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                            {s.department || 'Not provided'}
                          </span>
                        </td>
                        <td>
                          <Badge variant="success">Active</Badge>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <Button
                            variant="secondary"
                            size="sm"
                            icon={Eye}
                            onClick={() => handleOpenDetails(s)}
                          >
                            View Details
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Student Details Modal */}
          {selectedStudent && (
            <Modal
              isOpen={isDetailsOpen}
              onClose={() => setIsDetailsOpen(false)}
              title="Student Candidate Profile"
              maxWidth="560px"
              footer={
                <Button variant="secondary" onClick={() => setIsDetailsOpen(false)}>
                  Close
                </Button>
              }
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* Header Info */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    paddingBottom: '1.25rem',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-subtle)',
                      border: '1px solid var(--primary-border)',
                      color: 'var(--primary)',
                      fontWeight: 800,
                      fontSize: '1.125rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                  >
                    {selectedStudent.name
                      ? selectedStudent.name
                          .split(' ')
                          .filter(Boolean)
                          .map((n) => n[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase()
                      : 'ST'}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {selectedStudent.name}
                      </h3>
                      <Badge variant="success">Active</Badge>
                    </div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      Candidate ID: <strong>{selectedStudent.studentId || selectedStudent.identifier || 'Not provided'}</strong>
                    </div>
                  </div>
                </div>

                {/* Metadata Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.85rem' }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                      Registered Email
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {selectedStudent.email}
                    </span>
                  </div>

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                      Department
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {selectedStudent.department || 'Not provided'}
                    </span>
                  </div>

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                      Portal Access Role
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      Student Candidate
                    </span>
                  </div>

                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                      Registration Timestamp
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {selectedStudent.createdAt ? new Date(selectedStudent.createdAt).toLocaleDateString() : 'Not provided'}
                    </span>
                  </div>
                </div>

                {/* Enrolled Examinations Section */}
                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                    <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                      Assigned Examinations ({studentAssignments.length})
                    </h4>
                  </div>

                  {loadingAssignments ? (
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', padding: '0.75rem 0' }}>
                      Loading examination enrollment records...
                    </div>
                  ) : studentAssignments.length === 0 ? (
                    <div
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: '1rem',
                        textAlign: 'center',
                        fontSize: '0.8125rem',
                        color: 'var(--text-muted)'
                      }}
                    >
                      No examination assignments currently assigned to this student.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '180px', overflowY: 'auto' }}>
                      {studentAssignments.map((asgn) => {
                        const exam = asgn.exam;
                        const isCompleted = asgn.status === 'COMPLETED';
                        return (
                          <div
                            key={asgn.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '0.5rem 0.75rem',
                              backgroundColor: isCompleted ? 'var(--success-subtle)' : 'var(--surface-subtle)',
                              border: `1px solid ${isCompleted ? 'var(--success-border)' : 'var(--border)'}`,
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '0.8125rem'
                            }}
                          >
                            <div>
                              <strong style={{ color: 'var(--text-primary)' }}>
                                {exam ? exam.title : 'Examination'}
                              </strong>
                              <span style={{ color: 'var(--text-muted)', marginLeft: '0.35rem' }}>
                                ({exam ? exam.code : asgn.exam_id})
                              </span>
                            </div>
                            <Badge variant={isCompleted ? 'success' : 'primary'}>
                              {isCompleted ? 'Completed' : 'Assigned'}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </Modal>
          )}
        </main>
      </div>
    </div>
  );
};
