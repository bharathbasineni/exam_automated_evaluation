import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ExamCard } from '../../components/exam/ExamCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Table } from '../../components/ui/Table';
import { EmptyState } from '../../components/ui/EmptyState';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import { evaluationService } from '../../services/evaluationService';
import {
  BookOpen,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  Calendar
} from 'lucide-react';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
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
        console.error('Error loading student dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, [user]);

  // Derive metrics accurately from exam_assignment and mock results data (strictly published exams for students)
  const publishedAssignments = assignments.filter((a) => a.exam && a.exam.status === 'PUBLISHED');
  const totalAssigned = publishedAssignments.length;
  const availableAssigned = publishedAssignments.filter(
    (a) => a.status === 'ASSIGNED'
  ).length;
  const completedCount = publishedAssignments.filter((a) => a.status === 'COMPLETED').length;
  const passedCount = results.filter((r) => r.status === 'PASSED').length;
  const avgScore = results.length > 0
    ? (results.reduce((acc, curr) => acc + curr.percentage, 0) / results.length).toFixed(1)
    : 0;
  const clearanceRate = results.length > 0
    ? `${((passedCount / results.length) * 100).toFixed(0)}%`
    : '0%';

  return (
    <DashboardLayout>
      {/* 1. Academic Welcome Banner */}
      <div
        className="card"
        style={{
          padding: '1.5rem 1.75rem',
          marginBottom: '1.75rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1.25rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.35rem' }}>
            <Badge variant="primary">STUDENT PORTAL</Badge>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Candidate ID: <strong>{user?.identifier || user?.rollNumber || 'Not provided'}</strong> • Department: {user?.department || 'Not provided'}
            </span>
          </div>
          <h1 className="page-title">Welcome, {user?.name || 'Student'}</h1>
          <p className="page-subtitle">
            View your examinations, track your progress, and access your results.
          </p>
        </div>

        <Button
          variant="primary"
          icon={BookOpen}
          onClick={() => navigate('/student/exams')}
        >
          Browse Available Exams
        </Button>
      </div>

      {/* 2. Summary KPI Cards */}
      <div className="stat-grid" style={{ marginBottom: '2rem' }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Assigned Examinations
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {loading ? '...' : totalAssigned}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Enrolled curriculum tests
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
              <BookOpen size={20} />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Available to Attempt
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {loading ? '...' : availableAssigned}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Ready for assessment
              </div>
            </div>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--warning-subtle)',
                color: '#92400e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Clock size={20} />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Completed Examinations
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {loading ? '...' : completedCount}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Evaluated submissions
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
              <CheckCircle2 size={20} />
            </div>
          </div>
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: '0.775rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Average Performance
              </div>
              <div style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                {loading ? '...' : `${avgScore}%`}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {clearanceRate} clearance rate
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
              <Award size={20} />
            </div>
          </div>
        </Card>
      </div>

      {/* 3. Assigned Examinations Section */}
      <div style={{ marginBottom: '2.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem'
          }}
        >
          <div>
            <h2 className="section-title">Your Assigned Examinations</h2>
            <p className="text-small" style={{ marginTop: '0.15rem' }}>
              Curriculum tests assigned to your candidate profile
            </p>
          </div>
          <Link
            to="/student/exams"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            View all ({publishedAssignments.length}) <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Loading assigned examinations...
          </div>
        ) : publishedAssignments.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No examinations assigned."
            description="Examinations will appear here once assigned to your profile by faculty."
          />
        ) : (
          <div className="exam-grid">
            {publishedAssignments.map((assignment) => {
              const exam = assignment.exam;
              if (!exam) return null;
              const res = results.find((r) => r.examId === exam.id);
              const isCompleted = assignment.status === 'COMPLETED' || Boolean(res);
              return (
                <ExamCard
                  key={assignment.id}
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
      </div>

      {/* 4. Recent Results Section */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem'
          }}
        >
          <div>
            <h2 className="section-title">Recent Examination Results</h2>
            <p className="text-small" style={{ marginTop: '0.15rem' }}>
              Automated evaluation records for your completed submissions
            </p>
          </div>
          <Link
            to="/student/results"
            style={{
              fontSize: '0.8125rem',
              fontWeight: 600,
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem'
            }}
          >
            View complete history <ArrowRight size={14} />
          </Link>
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={Award}
            title="No examination results found"
            description="Results will appear here after you complete an examination."
          />
        ) : (
          <Table
            headers={[
              'Exam Name',
              'Subject',
              'Score',
              'Percentage',
              'Status',
              'Completed Date',
              'Action'
            ]}
          >
            {results.slice(0, 5).map((res) => (
              <tr key={res.id}>
                <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {res.examTitle}
                </td>
                <td style={{ color: 'var(--text-secondary)' }}>
                  {res.subject || 'Not available'}
                </td>
                <td style={{ fontWeight: 600 }}>
                  {res.scoreObtained} / {res.maxScore}
                </td>
                <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                  {res.percentage}%
                </td>
                <td>
                  <Badge variant={res.status === 'PASSED' ? 'success' : 'danger'}>
                    {res.status}
                  </Badge>
                </td>
                <td style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                  {new Date(res.completedAt).toLocaleDateString()}
                </td>
                <td>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/student/result/${res.id}`)}
                  >
                    View Result
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </DashboardLayout>
  );
};

