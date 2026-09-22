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
  ShieldCheck,
  CheckCircle2,
  XCircle,
  UserCheck
} from 'lucide-react';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [exams, setExams] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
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
        console.error('Error loading admin dashboard stats', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const totalExams = exams.length;
  const publishedExams = exams.filter((e) => e.status === 'PUBLISHED').length;
  const totalQuestions = questions.length;
  const totalSubmissions = submissions.length;
  const passedSubmissions = results.filter((r) => r.status === 'PASSED').length;
  const passRate = results.length > 0 ? ((passedSubmissions / results.length) * 100).toFixed(1) : 0;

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
                  Faculty & Examination Administration
                </span>
                <Badge variant="primary">Faculty Portal</Badge>
              </div>
              <h1 className="page-title">
                Welcome, {user?.name || 'Faculty'}
              </h1>
              <p className="page-subtitle">
                ID: <strong>{user?.identifier || 'Not provided'}</strong> • {user?.department || 'Examination Department'}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <Button
                variant="outline"
                icon={FileQuestion}
                onClick={() => navigate('/admin/questions')}
              >
                Question Bank
              </Button>
              <Button
                variant="primary"
                icon={PlusCircle}
                onClick={() => navigate('/admin/exams/create')}
              >
                Create Examination
              </Button>
            </div>
          </div>

          {/* KPI Metrics */}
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
              subtitle={`${publishedExams} Published • ${totalExams - publishedExams} Drafts`}
              icon={Layers}
              color="primary"
            />
            <DashboardCard
              title="Question Bank Repository"
              value={totalQuestions}
              subtitle="Multiple Choice Questions"
              icon={FileQuestion}
              color="warning"
            />
            <DashboardCard
              title="Graded Evaluations"
              value={results.length}
              subtitle="Completed candidate attempts"
              icon={Users}
              color="primary"
            />
            <DashboardCard
              title="Exam Submissions"
              value={totalSubmissions}
              subtitle="Recorded in evaluation engine"
              icon={FileCheck2}
              color="success"
            />
            <DashboardCard
              title="Pass Clearance Rate"
              value={`${passRate}%`}
              subtitle={`${passedSubmissions} Passed of ${results.length} graded`}
              icon={TrendingUp}
              color="success"
            />
          </div>

          {/* Two-Column Grid: Recent Exams & Recent Submissions */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
              gap: '2rem'
            }}
          >
            {/* Recent Exams */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Managed Examinations</h3>
                <Link to="/admin/exams" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
                  Manage All →
                </Link>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {exams.slice(0, 5).map((exam) => (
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
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{exam.title}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {exam.code} • {exam.durationMinutes} mins • {exam.totalMarks} marks • {assignments.filter((a) => a.exam_id === exam.id).length} candidates assigned
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Badge variant={exam.status === 'PUBLISHED' ? 'success' : 'secondary'}>
                        {exam.status}
                      </Badge>
                      <Link
                        to={`/admin/exams/${exam.id}`}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '0.25rem 0.5rem' }}
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Submissions */}
            <div className="card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Incoming Student Submissions</h3>
                <Link to="/admin/submissions" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary)' }}>
                  View All Submissions →
                </Link>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {submissions.slice(0, 5).map((sub) => (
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
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{sub.studentName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {sub.examTitle} ({sub.studentRoll})
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem', color: sub.percentage >= 50 ? '#065f46' : '#991b1b' }}>
                        {sub.score}/{sub.totalMarks} ({sub.percentage}%)
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        {new Date(sub.submittedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
