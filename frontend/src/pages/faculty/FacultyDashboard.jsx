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
import {
  Layers,
  FileQuestion,
  Users,
  FileCheck2,
  TrendingUp,
  PlusCircle,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RefreshCw,
  BookOpen,
  Send,
  Archive,
  Clock,
  Award,
  Sparkles
} from 'lucide-react';

export const FacultyDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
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
    } catch (err) {
      console.error('Error loading faculty dashboard stats', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Compute Live Metrics
  const totalExams = exams.length;
  const publishedExams = exams.filter((e) => e.status === 'PUBLISHED').length;
  const draftExams = exams.filter((e) => e.status === 'DRAFT').length;
  const archivedExams = exams.filter((e) => e.status === 'ARCHIVED').length;

  const totalQuestions = questions.length;
  const totalEnrollments = assignments.length;
  const totalEvaluations = results.length;
  const passedCount = results.filter((r) => r.status === 'PASSED').length;
  const passRate = totalEvaluations > 0 ? ((passedCount / totalEvaluations) * 100).toFixed(1) : 0;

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
              marginBottom: '2rem',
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
                  Evaluation Engine
                </span>
                <Badge variant="primary">Faculty Portal</Badge>
              </div>
              <h1 className="page-title">
                Welcome back, {user?.name || user?.email?.split('@')[0] || 'Faculty Member'}
              </h1>
              <p className="page-subtitle">
                Role: <strong>FACULTY</strong> • Email: {user?.email} • Division: {user?.department || 'Academic Department'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <Button variant="outline" icon={RefreshCw} onClick={loadData} disabled={loading} title="Refresh live statistics">
                Refresh
              </Button>
              <Button
                variant="outline"
                icon={Sparkles}
                onClick={() => navigate('/faculty/ai-generator')}
                style={{ borderColor: 'var(--primary-border)', color: 'var(--primary)', backgroundColor: 'var(--primary-subtle)' }}
              >
                AI Generator
              </Button>
              <Button
                variant="outline"
                icon={FileQuestion}
                onClick={() => navigate('/faculty/questions')}
              >
                Question Bank
              </Button>
              <Button
                variant="primary"
                icon={PlusCircle}
                onClick={() => navigate('/faculty/exams/create')}
              >
                Create Examination
              </Button>
            </div>
          </div>

          {/* Live KPI Metrics */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.25rem',
              marginBottom: '2.5rem'
            }}
          >
            <DashboardCard
              title="Total Examinations"
              value={totalExams}
              subtitle={`${publishedExams} Published • ${draftExams} Drafts • ${archivedExams} Archived`}
              icon={Layers}
              color="primary"
            />
            <DashboardCard
              title="Question Bank"
              value={totalQuestions}
              subtitle="Multiple choice questions registered"
              icon={FileQuestion}
              color="warning"
            />
            <DashboardCard
              title="Candidate Enrollments"
              value={totalEnrollments}
              subtitle="Active assignments to students"
              icon={Users}
              color="primary"
            />
            <DashboardCard
              title="Graded Evaluations"
              value={totalEvaluations}
              subtitle="Scored by automated evaluation engine"
              icon={FileCheck2}
              color="success"
            />
            <DashboardCard
              title="Pass Clearance Rate"
              value={`${passRate}%`}
              subtitle={`${passedCount} Passed of ${totalEvaluations} graded`}
              icon={TrendingUp}
              color="success"
            />
          </div>

          {/* Two-Column Grid: Managed Examinations & Recent Evaluation Results */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: '2rem'
            }}
          >
            {/* Managed Examinations */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                    Managed Examinations
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
                    Active test sets created for academic evaluation
                  </p>
                </div>
                <Link to="/faculty/exams" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  Manage All ({exams.length}) <ArrowRight size={14} />
                </Link>
              </div>

              {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading examinations...
                </div>
              ) : exams.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                  <p style={{ marginBottom: '1rem', fontSize: '0.875rem' }}>No examinations registered yet.</p>
                  <Button variant="primary" size="sm" icon={PlusCircle} onClick={() => navigate('/faculty/exams/create')}>
                    Create First Examination
                  </Button>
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
                            ID #{exam.id} • {exam.durationMinutes} mins • {exam.totalMarks} marks • {examAsgns.length} enrolled
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                          <Badge variant={isPublished ? 'success' : isDraft ? 'secondary' : 'warning'}>
                            {exam.status}
                          </Badge>
                          <Link
                            to={`/faculty/exams/${exam.id}`}
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                          >
                            {isDraft ? 'Edit' : 'View'}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Evaluated Results */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                    Recent Graded Evaluations
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
                    Real-time performance results from automated scoring
                  </p>
                </div>
                <Link to="/faculty/results" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  All Results ({results.length}) <ArrowRight size={14} />
                </Link>
              </div>

              {loading ? (
                <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Loading evaluations...
                </div>
              ) : results.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)' }}>
                  <Award size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.875rem' }}>No candidate evaluations recorded yet.</p>
                  <p style={{ fontSize: '0.75rem' }}>Submissions evaluated by the engine will appear here automatically.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {results.slice(0, 5).map((res) => {
                    const isPassed = res.status === 'PASSED';
                    return (
                      <div
                        key={res.id}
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
                            Candidate: {res.studentId}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {res.examTitle} • {res.completedAt ? new Date(res.completedAt).toLocaleDateString() : 'Recent'}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '0.9rem', color: isPassed ? '#065f46' : '#991b1b' }}>
                              {res.scoreObtained} / {res.maxScore}
                            </div>
                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {res.percentage}%
                            </div>
                          </div>

                          <Badge variant={isPassed ? 'success' : 'danger'}>
                            {res.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
