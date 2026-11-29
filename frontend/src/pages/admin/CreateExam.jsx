import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { examService } from '../../services/examService';
import { PlusCircle, ArrowLeft, Save, AlertCircle, CheckCircle2 } from 'lucide-react';

export const CreateExam = () => {
  const navigate = useNavigate();
  const { user, isFaculty } = useAuth();
  const examsListPath = isFaculty ? '/faculty/exams' : '/admin/exams';

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    durationMinutes: 30,
    totalMarks: 30,
    examType: 'MCQ'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.title.trim()) {
      setError('Examination title is required.');
      return;
    }

    const duration = Number(formData.durationMinutes);
    if (!duration || duration < 1) {
      setError('Duration must be at least 1 minute.');
      return;
    }

    const marks = Number(formData.totalMarks);
    if (!marks || marks < 1) {
      setError('Total marks must be at least 1.');
      return;
    }

    setLoading(true);

    try {
      const created = await examService.createExam({
        title: formData.title.trim(),
        description: formData.description.trim(),
        durationMinutes: duration,
        totalMarks: marks,
        examType: formData.examType
      });

      setSuccess(`Examination "${created.title}" (${created.examType || formData.examType}) created successfully in DRAFT status.`);
      setTimeout(() => {
        navigate(examsListPath);
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to create examination.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <button
              onClick={() => navigate(examsListPath)}
              className="btn btn-ghost btn-sm"
              style={{ marginBottom: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
            >
              <ArrowLeft size={16} /> Back to Manage Exams
            </button>

            <div className="card" style={{ padding: '2.25rem' }}>
              <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  <Badge variant="secondary">Status: DRAFT (Initial)</Badge>
                </div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Create New Examination
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Configure assessment parameters in the distributed exam service. All new examinations start as DRAFT until questions are added and published.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    color: 'var(--danger)',
                    backgroundColor: 'var(--danger-light)',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    color: 'var(--success)',
                    backgroundColor: 'var(--success-subtle, #ecfdf5)',
                    border: '1px solid var(--success-border, #a7f3d0)',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <Input
                  label="Examination Title"
                  name="title"
                  placeholder="e.g. Distributed Systems & Service Oriented Architecture"
                  value={formData.title}
                  required
                  maxLength={200}
                  onChange={handleChange}
                />

                <Input
                  label="Exam Description"
                  name="description"
                  as="textarea"
                  placeholder="Summary of topics tested (optional, max 2000 characters)..."
                  value={formData.description}
                  rows={3}
                  maxLength={2000}
                  onChange={handleChange}
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
                  <Input
                    label="Duration (Minutes)"
                    type="number"
                    name="durationMinutes"
                    min="1"
                    value={formData.durationMinutes}
                    required
                    onChange={handleChange}
                    helperText="Total allocated time for students to finish the test."
                  />

                  <Input
                    label="Target Total Marks"
                    type="number"
                    name="totalMarks"
                    min="1"
                    value={formData.totalMarks}
                    required
                    onChange={handleChange}
                    helperText="Sum of question marks must equal this value before publishing."
                  />
                </div>

                <div style={{ marginTop: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
                    Examination Format & Evaluation Mode
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                    <div
                      onClick={() => setFormData({ ...formData, examType: 'MCQ' })}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${formData.examType === 'MCQ' ? 'var(--primary, #4f46e5)' : 'var(--border)'}`,
                        backgroundColor: formData.examType === 'MCQ' ? 'rgba(79, 70, 229, 0.04)' : 'var(--surface)',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text-main)' }}>
                          Multiple Choice (MCQ)
                        </span>
                        <input
                          type="radio"
                          name="examType"
                          value="MCQ"
                          checked={formData.examType === 'MCQ'}
                          onChange={handleChange}
                        />
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                        Standard 4-option questions with automatic single-key grading and instant results.
                      </p>
                    </div>

                    <div
                      onClick={() => setFormData({ ...formData, examType: 'DESCRIPTIVE' })}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${formData.examType === 'DESCRIPTIVE' ? 'var(--primary, #4f46e5)' : 'var(--border)'}`,
                        backgroundColor: formData.examType === 'DESCRIPTIVE' ? 'rgba(79, 70, 229, 0.04)' : 'var(--surface)',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text-main)' }}>
                          Descriptive & Handwritten Booklet
                        </span>
                        <input
                          type="radio"
                          name="examType"
                          value="DESCRIPTIVE"
                          checked={formData.examType === 'DESCRIPTIVE'}
                          onChange={handleChange}
                        />
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                        Multi-page PDF booklets, model answers, detailed rubric criteria, and AI multimodal grading.
                      </p>
                    </div>

                    {/* HYBRID card */}
                    <div
                      onClick={() => setFormData({ ...formData, examType: 'HYBRID' })}
                      style={{
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        border: `2px solid ${formData.examType === 'HYBRID' ? 'var(--primary, #4f46e5)' : 'var(--border)'}`,
                        backgroundColor: formData.examType === 'HYBRID' ? 'rgba(79, 70, 229, 0.04)' : 'var(--surface)',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                        <span style={{ fontWeight: 700, fontSize: '0.925rem', color: 'var(--text-main)' }}>
                          Hybrid (MCQ + Descriptive)
                        </span>
                        <input
                          type="radio"
                          name="examType"
                          value="HYBRID"
                          checked={formData.examType === 'HYBRID'}
                          onChange={handleChange}
                        />
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                        Combined exam with both auto-graded MCQ section and AI-assisted handwritten descriptive section. Faculty approval required before combined results are released.
                      </p>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--surface-muted, #f8fafc)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                    marginTop: '1.25rem',
                    fontSize: '0.8125rem',
                    color: 'var(--text-muted)'
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>Workflow Note:</strong>{' '}
                  {formData.examType === 'DESCRIPTIVE' ? (
                    <span>
                      Once created, you will configure descriptive questions, model answers, and rubric criteria in the Rubric Studio. Student handwritten PDF booklets will be evaluated using AI with faculty review.
                    </span>
                  ) : formData.examType === 'HYBRID' ? (
                    <span>
                      Once created, add MCQ questions in the Question Bank <strong>and</strong> descriptive questions in the Rubric Studio. The exam can be published when the combined marks of all questions equal <strong>{formData.totalMarks || 0}</strong>. Faculty must approve the descriptive section before the combined score is released to students.
                    </span>
                  ) : (
                    <span>
                      Once created, you will add multiple-choice questions in the Question Bank. The exam can be published when the total marks of all questions equal <strong>{formData.totalMarks || 0}</strong>.
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.75rem' }}>
                  <Button variant="secondary" onClick={() => navigate(examsListPath)} disabled={loading}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" loading={loading} disabled={loading} icon={Save}>
                    Save & Create Exam
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
