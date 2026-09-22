import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ExamCard } from '../../components/exam/ExamCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import { evaluationService } from '../../services/evaluationService';
import { Search, BookOpen, Filter, RotateCcw } from 'lucide-react';

export const AvailableExams = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  useEffect(() => {
    const fetchExamsAndResults = async () => {
      try {
        if (!user?.id) {
          setAssignments([]);
          setResults([]);
          setLoading(false);
          return;
        }
        const studentId = user.id;
        const [assignedData, studentResults] = await Promise.all([
          assignmentService.getStudentAssignments(studentId),
          evaluationService.getStudentResults(studentId)
        ]);
        setAssignments(assignedData);
        setResults(studentResults);
      } catch (err) {
        console.error('Failed to fetch assigned exams', err);
      } finally {
        setLoading(false);
      }
    };
    fetchExamsAndResults();
  }, [user]);

  const publishedAssignments = assignments.filter((a) => a.exam && a.exam.status === 'PUBLISHED');
  const subjects = ['ALL', ...new Set(publishedAssignments.map((a) => a.exam?.subject).filter(Boolean))];

  const filteredAssignments = publishedAssignments.filter((item) => {
    const exam = item.exam;
    if (!exam || exam.status !== 'PUBLISHED') return false;

    const term = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !term ||
      exam.title.toLowerCase().includes(term) ||
      exam.code.toLowerCase().includes(term) ||
      (exam.description && exam.description.toLowerCase().includes(term));

    const matchesSubject = selectedSubject === 'ALL' || exam.subject === selectedSubject;

    const res = results.find((r) => r.examId === exam.id);
    const isCompleted = item.status === 'COMPLETED' || Boolean(res);

    let matchesStatus = true;
    if (selectedStatus === 'AVAILABLE') {
      matchesStatus = !isCompleted && item.status === 'ASSIGNED';
    } else if (selectedStatus === 'COMPLETED') {
      matchesStatus = isCompleted;
    }

    return matchesSearch && matchesSubject && matchesStatus;
  });

  const availableCount = publishedAssignments.filter(
    (a) => a.status === 'ASSIGNED'
  ).length;

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedSubject('ALL');
    setSelectedStatus('ALL');
  };

  return (
    <DashboardLayout>
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '1.75rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <Badge variant="primary">ACADEMIC EXAMINATIONS</Badge>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Session: 2026 Academic Term
            </span>
          </div>
          <h1 className="page-title">Available Examinations</h1>
          <p className="page-subtitle">
            Select an exam below to review the instructions or start your assessment session.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Badge variant="primary">
            {loading ? '...' : `${availableCount} Available to Attempt`}
          </Badge>
          <Badge variant="secondary">
            {loading ? '...' : `${publishedAssignments.length} Total Assigned`}
          </Badge>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.75rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem'
        }}
      >
        <div style={{ flex: '1', minWidth: '260px', position: 'relative' }}>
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
            className="form-input"
            style={{ paddingLeft: '2.25rem' }}
            placeholder="Search by exam title, course code (e.g. CS101)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              Subject:
            </span>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="form-select"
              style={{ width: 'auto', minWidth: '150px' }}
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub === 'ALL' ? 'All Subjects' : sub}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              Status:
            </span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="form-select"
              style={{ width: 'auto', minWidth: '150px' }}
            >
              <option value="ALL">All Assigned</option>
              <option value="AVAILABLE">Available to Attempt</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {(searchTerm || selectedSubject !== 'ALL' || selectedStatus !== 'ALL') && (
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={handleResetFilters}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Showing count indicator */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1rem',
          fontSize: '0.8125rem',
          color: 'var(--text-muted)'
        }}
      >
        <span>
          Showing {filteredAssignments.length} of {assignments.length} assigned examinations
        </span>
      </div>

      {/* Grid of Exam Cards */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Loading assigned examinations...
        </div>
      ) : filteredAssignments.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No examinations matched your query"
          description="Try adjusting your search terms, subject, or status filter."
          action={
            <Button variant="secondary" size="sm" onClick={handleResetFilters}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="exam-grid">
          {filteredAssignments.map((item) => {
            const exam = item.exam;
            const res = results.find((r) => r.examId === exam.id);
            const isCompleted = item.status === 'COMPLETED' || Boolean(res);
            return (
              <ExamCard
                key={item.id}
                exam={exam}
                isCompleted={isCompleted}
                completedResult={res}
                onStart={(id) => navigate(`/student/exam/${id}`)}
                onViewInstructions={(e) => navigate(`/student/exam/${e.id}/instructions`)}
              />
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
};

