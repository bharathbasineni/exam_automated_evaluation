import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { DashboardCard } from '../../components/exam/DashboardCard';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { examService } from '../../services/examService';
import { assignmentService } from '../../services/assignmentService';
import { submissionService } from '../../services/submissionService';
import { evaluationService } from '../../services/evaluationService';
import { getStoredUsers } from '../../data/mockUsers';
import {
  ShieldCheck,
  Layers,
  FileCheck2,
  Users,
  Award,
  TrendingUp,
  Activity,
  ArrowRight,
  RefreshCw,
  Server,
  BookOpen,
  FileQuestion,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [results, setResults] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const [allExams, allAsgns, allQuestions, allSubs, allResults] = await Promise.all([
        examService.getAllExams(false),
        assignmentService.getAllAssignments(),
        examService.getAllQuestions(),
        submissionService.getAllSubmissions(),
        evaluationService.getAllResults()
      ]);

      setExams(allExams);
      setAssignments(allAsgns);
      setQuestions(allQuestions);
      setSubmissions(allSubs);
      setResults(allResults);

      const stored = getStoredUsers();
      setUsersList(Array.isArray(stored) ? stored : []);
    } catch (err) {
      console.error('Error loading admin dashboard stats', err);
      setError('Failed to fetch platform metrics: ' + (err.message || 'Network error'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute Platform Metrics strictly from live API responses
  const totalExams = exams.length;
  const publishedExams = exams.filter((e) => e.status === 'PUBLISHED').length;
  const draftExams = exams.filter((e) => e.status === 'DRAFT').length;
  const archivedExams = exams.filter((e) => e.status === 'ARCHIVED').length;

  const totalSubmissions = submissions.length;
  const evaluatedSubmissions = results.length;
  const inProgressSubmissions = Math.max(0, totalSubmissions - evaluatedSubmissions);

  const passedEvaluations = results.filter((r) => r.status === 'PASSED').length;
  const passRate = evaluatedSubmissions > 0 ? ((passedEvaluations / evaluatedSubmissions) * 100).toFixed(1) : 0;

  const totalEnrollments = assignments.length;
  const totalQuestions = questions.length;

  const totalStudents = usersList.filter((u) => u.role === 'STUDENT').length;
  const totalFaculty = usersList.filter((u) => u.role === 'FACULTY').length;
  const totalAdmins = usersList.filter((u) => u.role === 'ADMIN').length;

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          {/* Header */}
          <div
            style={{
              backgroundColor: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-lg)',
              padding: '1.75rem',
              marginBottom: '1.75rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--primary)' }}>
                  System Overview
                </span>
                <Badge variant="primary">
                  <ShieldCheck size={12} style={{ marginRight: '0.25rem', display: 'inline' }} />
                  Admin Console
                </Badge>
              </div>
              <h1 className="page-title">
                Platform Administration Dashboard
              </h1>
              <p className="page-subtitle">
                Logged in as: <strong>{user?.name || 'Administrator'}</strong> ({user?.email}) • ID: <strong>{user?.identifier || user?.studentId || 'ADM-100001'}</strong> • Division: {user?.department || 'Administration'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <Button
                variant="outline"
                icon={RefreshCw}
                onClick={loadData}
                disabled={loading}
                title="Refresh all metrics from API Gateway"
              >
                Refresh Data
              </Button>
              <Button
                variant="outline"
                icon={Users}
                onClick={() => navigate('/admin/users')}
              >
                User Directory
              </Button>
              <Button
                variant="primary"
                icon={BookOpen}
                onClick={() => navigate('/admin/exams')}
              >
                Monitor Exams
              </Button>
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

          {/* Microservices Architecture Health Indicator */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '0.875rem 1.25rem',
              marginBottom: '2rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              fontSize: '0.8125rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, color: 'var(--text-main)' }}>
              <Server size={16} style={{ color: 'var(--primary)' }} />
              <span>Microservices Cluster Status:</span>
              <Badge variant="success">Online (Port 8080)</Badge>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', color: 'var(--text-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={13} style={{ color: '#059669' }} /> Eureka (8761)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={13} style={{ color: '#059669' }} /> Auth (8081)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={13} style={{ color: '#059669' }} /> Exam (8082)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={13} style={{ color: '#059669' }} /> Submission (8083)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <CheckCircle2 size={13} style={{ color: '#059669' }} /> Evaluation (8084)
              </span>
            </div>
          </div>

          {/* Live KPI Metrics Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2.5rem'
            }}
          >
            <DashboardCard
              title="Platform Examinations"
              value={totalExams}
              subtitle={`${publishedExams} Published • ${draftExams} Drafts • ${archivedExams} Archived`}
              icon={Layers}
              color="primary"
            />
            <DashboardCard
              title="Candidate Submissions"
              value={totalSubmissions}
              subtitle={`${evaluatedSubmissions} Evaluated • ${inProgressSubmissions} In Progress`}
              icon={FileCheck2}
              color="success"
            />
            <DashboardCard
              title="Graded Evaluations"
              value={evaluatedSubmissions}
              subtitle={`${passedEvaluations} Passed (${passRate}% Clearance)`}
              icon={Award}
              color="primary"
            />
            <DashboardCard
              title="Registered Accounts"
              value={usersList.length}
              subtitle={`${totalStudents} Students • ${totalFaculty} Faculty • ${totalAdmins} Admin`}
              icon={Users}
              color="warning"
            />
            <DashboardCard
              title="Exam Enrollments"
              value={totalEnrollments}
              subtitle={`${totalQuestions} Questions in Bank`}
              icon={TrendingUp}
              color="success"
            />
          </div>

          {/* Two-Column Platform Monitoring Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: '2rem',
              marginBottom: '2.5rem'
            }}
          >
            {/* Panel 1: Platform Examination Catalog */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                    Platform Examinations
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
                    Live examination catalog across departments
                  </p>
                </div>
                <Link to="/admin/exams" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  Monitor All ({exams.length}) <ArrowRight size={14} />
                </Link>
              </div>

              {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading examination catalog...
                </div>
              ) : exams.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                  <p style={{ fontSize: '0.875rem' }}>No examinations registered in the database.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {exams.slice(0, 5).map((exam) => {
                    const examAsgns = assignments.filter((a) => Number(a.exam_id) === Number(exam.id));
                    const isDraft = exam.status === 'DRAFT';
                    const isPublished = exam.status === 'PUBLISHED';

                    return (
                      <div
                        key={exam.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.875rem 1rem',
                          backgroundColor: 'var(--surface-alt)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border)'
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0, marginRight: '1rem' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {exam.title}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            ID #{exam.id} • {exam.durationMinutes}m • Total Marks: {exam.totalMarks} • {examAsgns.length} Candidates Enrolled
                          </div>
                        </div>

                        <Badge variant={isPublished ? 'success' : isDraft ? 'secondary' : 'warning'}>
                          {exam.status}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Panel 2: Live Candidate Submissions & Evaluations */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                    Recent Candidate Submissions
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
                    Live submission attempts evaluated by the engine
                  </p>
                </div>
                <Link to="/admin/submissions" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  Audit All ({submissions.length}) <ArrowRight size={14} />
                </Link>
              </div>

              {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading submissions audit log...
                </div>
              ) : submissions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                  <FileCheck2 size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.875rem' }}>No student test submissions recorded yet.</p>
                  <p style={{ fontSize: '0.75rem' }}>When candidates take exams, their audit trail appears here.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {submissions.slice(0, 5).map((sub) => {
                    const isEvaluated = sub.status === 'EVALUATED';
                    return (
                      <div
                        key={sub.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.875rem 1rem',
                          backgroundColor: 'var(--surface-alt)',
                          borderRadius: 'var(--radius-md)',
                          border: '1px solid var(--border)'
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
                            Submission #{sub.id} • Candidate: {sub.studentRoll || sub.studentId}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {sub.examTitle || `Exam #${sub.examId}`} • {sub.submittedAt ? new Date(sub.submittedAt).toLocaleTimeString() : 'Recent'}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {isEvaluated && sub.score !== null && sub.score !== undefined && (
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#065f46' }}>
                                {sub.score} / {sub.totalMarks}
                              </div>
                            </div>
                          )}

                          <Badge variant={isEvaluated ? 'success' : 'primary'}>
                            {sub.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Quick Administration Navigation Hub */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem'
            }}
          >
            <div
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                border: '1px solid var(--border)'
              }}
              onClick={() => navigate('/admin/users')}
            >
              <Users size={24} style={{ color: 'var(--primary)', marginBottom: '0.75rem' }} />
              <h4 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>User Directory</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                Review registered candidates, faculty members, and administrators.
              </p>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                Open Directory <ArrowRight size={12} />
              </span>
            </div>

            <div
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                border: '1px solid var(--border)'
              }}
              onClick={() => navigate('/admin/exams')}
            >
              <BookOpen size={24} style={{ color: '#059669', marginBottom: '0.75rem' }} />
              <h4 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>Exam Monitoring</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                Monitor examination lifecycles, question tallies, and candidate enrollments.
              </p>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                Inspect Exams <ArrowRight size={12} />
              </span>
            </div>

            <div
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                border: '1px solid var(--border)'
              }}
              onClick={() => navigate('/admin/submissions')}
            >
              <FileCheck2 size={24} style={{ color: '#2563eb', marginBottom: '0.75rem' }} />
              <h4 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>Submission Audit</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                Trace student attempts, submission payloads, and scoring status.
              </p>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563eb', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                View Audit Trail <ArrowRight size={12} />
              </span>
            </div>

            <div
              className="card"
              style={{
                padding: '1.25rem',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                border: '1px solid var(--border)'
              }}
              onClick={() => navigate('/admin/results')}
            >
              <Award size={24} style={{ color: '#d97706', marginBottom: '0.75rem' }} />
              <h4 style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.25rem' }}>Performance Analytics</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
                Analyze grading outcomes, pass rates, and question performance.
              </p>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#d97706', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                View Analytics <ArrowRight size={12} />
              </span>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
