import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { DashboardCard } from '../../components/exam/DashboardCard';
import { Badge } from '../../components/common/Badge';
import { evaluationService } from '../../services/evaluationService';
import { BarChart3, TrendingUp, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';

export const AdminResults = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const data = await evaluationService.getAllResults();
        setResults(data);
      } catch (err) {
        console.error('Failed to load admin results', err);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, []);

  const total = results.length;
  const passed = results.filter((r) => r.status === 'PASSED').length;
  const failed = total - passed;
  const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : 0;
  const avgPct = total > 0
    ? (results.reduce((acc, r) => acc + r.percentage, 0) / total).toFixed(1)
    : 0;

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Evaluation Engine Analytics & Results
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Consolidated academic performance data processed by the automated evaluation microservice
            </p>
          </div>

          {/* Analytics Cards */}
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
              subtitle={`${passed} Passed, ${failed} Needs Improvement`}
              icon={TrendingUp}
              color="success"
            />
            <DashboardCard
              title="Average Percentage"
              value={`${avgPct}%`}
              subtitle="Mean aggregate score"
              icon={TrendingUp}
              color="warning"
            />
            <DashboardCard
              title="Passed Candidates"
              value={passed}
              subtitle="Cleared minimum passing criteria"
              icon={CheckCircle2}
              color="success"
            />
          </div>

          {/* Table */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.25rem' }}>
              Individual Evaluation Records
            </h3>

            {loading ? (
              <div>Loading evaluation results...</div>
            ) : results.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No evaluation records found.</p>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Roll Number</th>
                      <th>Exam Title</th>
                      <th>Score</th>
                      <th>Percentage</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((res) => (
                      <tr key={res.id}>
                        <td style={{ fontWeight: 700 }}>{res.studentName}</td>
                        <td style={{ color: 'var(--secondary)' }}>{res.studentRoll}</td>
                        <td style={{ fontWeight: 600 }}>{res.examTitle}</td>
                        <td style={{ fontWeight: 700 }}>
                          {res.scoreObtained}/{res.maxScore}
                        </td>
                        <td style={{ fontWeight: 800 }}>{res.percentage}%</td>
                        <td>
                          <Badge variant={res.status === 'PASSED' ? 'success' : 'danger'}>
                            {res.status}
                          </Badge>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(res.completedAt).toLocaleDateString()}
                        </td>
                        <td>
                          <Link
                            to={`/student/result/${res.id}`}
                            className="btn btn-outline btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            Details <ArrowRight size={12} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
