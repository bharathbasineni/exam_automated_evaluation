import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Input } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import { submissionService } from '../../services/submissionService';
import { FileCheck2, ArrowRight, Search, Clock } from 'lucide-react';

export const Submissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        const data = await submissionService.getAllSubmissions();
        setSubmissions(data);
      } catch (err) {
        console.error('Failed to load submissions', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubmissions();
  }, []);

  const filtered = submissions.filter(
    (s) =>
      s.studentName.toLowerCase().includes(search.toLowerCase()) ||
      s.studentRoll.toLowerCase().includes(search.toLowerCase()) ||
      s.examTitle.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Candidate Submissions
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Real-time audit log of test attempts received and scored by the automated evaluation engine
            </p>
          </div>

          <div style={{ marginBottom: '1.5rem', maxWidth: '400px' }}>
            <Input
              placeholder="Search candidate name, roll no, or exam..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: 0 }}
            />
          </div>

          {loading ? (
            <div>Loading submission logs...</div>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
              <FileCheck2 size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
              <p style={{ color: 'var(--text-muted)' }}>No student submissions found matching the query.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Submission ID</th>
                    <th>Candidate Name</th>
                    <th>Roll Number</th>
                    <th>Exam Title</th>
                    <th>Score / Total</th>
                    <th>Percentage</th>
                    <th>Engine Status</th>
                    <th>Timestamp</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sub) => {
                    const isPass = sub.percentage >= 50;
                    return (
                      <tr key={sub.id}>
                        <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {sub.id}
                        </td>
                        <td style={{ fontWeight: 700 }}>{sub.studentName}</td>
                        <td style={{ color: 'var(--secondary)' }}>{sub.studentRoll}</td>
                        <td style={{ fontWeight: 600 }}>{sub.examTitle}</td>
                        <td style={{ fontWeight: 700 }}>
                          {sub.score} / {sub.totalMarks}
                        </td>
                        <td style={{ fontWeight: 800, color: isPass ? '#065f46' : '#991b1b' }}>
                          {sub.percentage}%
                        </td>
                        <td>
                          <Badge variant={isPass ? 'success' : 'danger'}>
                            {sub.status || 'EVALUATED'}
                          </Badge>
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {new Date(sub.submittedAt).toLocaleString()}
                        </td>
                        <td>
                          {sub.resultId && (
                            <Link
                              to={`/student/result/${sub.resultId}`}
                              className="btn btn-outline btn-sm"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                            >
                              Review <ArrowRight size={12} />
                            </Link>
                          )}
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
