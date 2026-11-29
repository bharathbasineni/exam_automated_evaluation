import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { examService } from '../../services/examService';
import { ArrowLeft, Save, AlertCircle, FileQuestion, CheckCircle2, Lock } from 'lucide-react';

export const EditExam = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isFaculty } = useAuth();
  const examsListPath = isFaculty ? '/faculty/exams' : '/admin/exams';
  const questionsPath = isFaculty ? '/faculty/questions' : '/admin/questions';

  const [formData, setFormData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const data = await examService.getExamById(id);
        setFormData(data);
      } catch (err) {
        setError(err.message || 'Failed to load examination');
      } finally {
        setLoading(false);
      }
    };
    fetchExam();
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const isDraft = formData?.status === 'DRAFT';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isDraft) {
      setError('Cannot edit examination. Only exams in DRAFT status can be modified.');
      return;
    }

    if (!formData.title?.trim()) {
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

    setError('');
    setSuccess('');
    setSaving(true);

    try {
      await examService.updateExam(id, {
        title: formData.title.trim(),
        description: (formData.description || '').trim(),
        durationMinutes: duration,
        totalMarks: marks
      });

      setSuccess('Examination parameters updated successfully.');
      setTimeout(() => {
        navigate(examsListPath);
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to update examination');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="app-layout">
        <Navbar />
        <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-muted)' }}>
          Loading examination details...
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <Navbar />
      <div className="dashboard-layout">
        <Sidebar />
        <main className="dashboard-content">
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
              <button
                onClick={() => navigate(examsListPath)}
                className="btn btn-ghost btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <ArrowLeft size={16} /> Back to Examinations
              </button>

              <button
                onClick={() => navigate(questionsPath)}
                className="btn btn-ghost btn-sm"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary)' }}
              >
                <FileQuestion size={16} /> Manage Questions
              </button>
            </div>

            <div className="card" style={{ padding: '2.25rem' }}>
              <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.25rem' }}>
                    Edit Examination: {formData?.title}
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Exam ID #{formData?.id} • Status: <Badge variant={isDraft ? 'secondary' : formData?.status === 'PUBLISHED' ? 'success' : 'warning'}>{formData?.status}</Badge>
                  </p>
                </div>
              </div>

              {!isDraft && (
                <div
                  style={{
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fef3c7',
                    borderLeft: '4px solid #f59e0b',
                    borderRadius: 'var(--radius-md)',
                    padding: '1rem',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem'
                  }}
                >
                  <Lock size={20} style={{ color: '#d97706', flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong style={{ color: '#92400e', display: 'block', marginBottom: '0.25rem' }}>
                      Examination is Locked ({formData?.status})
                    </strong>
                    <p style={{ color: '#b45309', fontSize: '0.85rem', margin: 0, lineHeight: 1.5 }}>
                      The backend evaluation engine enforces strict immutability for examinations that are not in <strong>DRAFT</strong> status.
                      Once an exam is published or archived, its configuration parameters, questions, and scoring cannot be altered to preserve evaluation integrity for candidate submissions.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div
                  style={{
                    color: 'var(--danger)',
                    backgroundColor: 'var(--danger-light, #fee2e2)',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  style={{
                    color: '#065f46',
                    backgroundColor: '#ecfdf5',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    marginBottom: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    fontSize: '0.875rem'
                  }}
                >
                  <CheckCircle2 size={18} />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <Input
                  label="Examination Title"
                  name="title"
                  value={formData?.title || ''}
                  required
                  disabled={!isDraft || saving}
                  onChange={handleChange}
                />

                <Input
                  label="Exam Description"
                  name="description"
                  as="textarea"
                  value={formData?.description || ''}
                  rows={3}
                  disabled={!isDraft || saving}
                  onChange={handleChange}
                  placeholder="Comprehensive syllabus guidelines, target audience, or objectives..."
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                  <Input
                    label="Duration (Minutes)"
                    type="number"
                    name="durationMinutes"
                    min="1"
                    value={formData?.durationMinutes || ''}
                    required
                    disabled={!isDraft || saving}
                    onChange={handleChange}
                  />

                  <Input
                    label="Total Marks"
                    type="number"
                    name="totalMarks"
                    min="1"
                    value={formData?.totalMarks || ''}
                    required
                    disabled={!isDraft || saving}
                    onChange={handleChange}
                    helperText="Question mark sum must equal Total Marks upon publication"
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                  <Button variant="secondary" onClick={() => navigate(examsListPath)}>
                    {isDraft ? 'Cancel' : 'Back'}
                  </Button>
                  {isDraft && (
                    <Button type="submit" variant="primary" loading={saving} icon={Save}>
                      Save Changes
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

