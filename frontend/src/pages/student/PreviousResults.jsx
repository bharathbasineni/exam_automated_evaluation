import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { evaluationService } from '../../services/evaluationService';
import { Award, CheckCircle, XCircle, Clock, ArrowRight, BookOpen } from 'lucide-react';

export const PreviousResults = () => {
  const { user } = useAuth();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const data = await evaluationService.getStudentResults(user?.id);
        setResults(data);
      } catch (err) {
        console.error('Failed to load previous results', err);
      } finally {
        setLoading(false);
      }
    };
    fetchResults();
  }, [user]);

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
            <div>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Examination History & Results
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                All automated evaluation reports generated for candidate {user?.name}
              </p>
            </div>

            <Link to="/student/exams" className="btn btn-primary btn-sm">
              <BookOpen size={16} /> Take New Exam
            </Link>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}>Loading evaluation records...</div>
          ) : results.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
              <Award size={42} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>No examination attempts recorded</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                You have not completed any online examinations yet.
              </p>
              <Link to="/student/exams" className="btn btn-primary">
                Explore Available Exams
              </Link>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Examination Title</th>
                    <th>Course Code / Subject</th>
                    <th>Score Obtained</th>
                    <th>Percentage</th>
                    <th>Correct / Wrong</th>
                    <th>Result Status</th>
                    <th>Submitted At</th>
                    <th>Review</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((res) => {
                    const isPassed = res.status === 'PASSED';
                    return (
                      <tr key={res.id}>
                        <td style={{ fontWeight: 700 }}>{res.examTitle}</td>
                        <td style={{ color: 'var(--secondary)' }}>{res.subject || 'Not available'}</td>
                        <td style={{ fontWeight: 700 }}>
                          {res.scoreObtained} / {res.maxScore}
                        </td>
                        <td style={{ fontWeight: 800, color: isPassed ? 'var(--success)' : 'var(--danger)' }}>
                          {res.percentage}%
                        </td>
                        <td style={{ fontSize: '0.8rem' }}>
                          <span style={{ color: '#065f46', fontWeight: 600 }}>{res.correctCount} correct</span>,{' '}
                          <span style={{ color: '#991b1b' }}>{res.incorrectCount} wrong</span>
                        </td>
                        <td>
                          <Badge variant={isPassed ? 'success' : 'danger'}>
                            {res.status}
                          </Badge>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                          {new Date(res.completedAt).toLocaleString()}
                        </td>
                        <td>
                          <Link
                            to={`/student/result/${res.id}`}
                            className="btn btn-outline btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            Breakdown <ArrowRight size={12} />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
