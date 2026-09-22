import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '../../components/layout/Navbar';
import { Sidebar } from '../../components/layout/Sidebar';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { examService } from '../../services/examService';
import { ArrowLeft, Save } from 'lucide-react';

export const EditExam = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const data = await examService.getExamById(id);
        setFormData({
          ...data,
          instructions: Array.isArray(data.instructions)
            ? data.instructions.join('\n')
            : data.instructions || ''
        });
      } catch (err) {
        setError('Failed to load examination');
      } finally {
        setLoading(false);
      }
    };
    fetchExam();
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const formattedInstructions = formData.instructions
        .split('\n')
        .map((i) => i.trim())
        .filter(Boolean);

      await examService.updateExam(id, {
        ...formData,
        durationMinutes: Number(formData.durationMinutes),
        totalMarks: Number(formData.totalMarks),
        passingMarks: Number(formData.passingMarks),
        instructions: formattedInstructions
      });

      navigate('/admin/exams');
    } catch (err) {
      setError(err.message || 'Failed to update exam');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="app-layout">
        <Navbar />
        <div style={{ textAlign: 'center', padding: '4rem' }}>Loading exam details...</div>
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
            <button
              onClick={() => navigate('/admin/exams')}
              className="btn btn-ghost btn-sm"
              style={{ marginBottom: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
            >
              <ArrowLeft size={16} /> Back to Manage Exams
            </button>

            <div className="card" style={{ padding: '2.25rem' }}>
              <div style={{ marginBottom: '1.75rem', borderBottom: '1px solid var(--border)', paddingBottom: '1rem' }}>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
                  Edit Examination: {formData?.title}
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Update examination parameters and publish status
                </p>
              </div>

              {error && (
                <div style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-light)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.25rem' }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <Input
                  label="Examination Title"
                  name="title"
                  value={formData.title}
                  required
                  onChange={handleChange}
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <Input
                    label="Course Code"
                    name="code"
                    value={formData.code}
                    required
                    onChange={handleChange}
                  />

                  <Input
                    label="Subject / Domain"
                    name="subject"
                    value={formData.subject}
                    required
                    onChange={handleChange}
                  />
                </div>

                <Input
                  label="Exam Description"
                  name="description"
                  as="textarea"
                  value={formData.description}
                  rows={2}
                  onChange={handleChange}
                />

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
                  <Input
                    label="Duration (Minutes)"
                    type="number"
                    name="durationMinutes"
                    value={formData.durationMinutes}
                    required
                    onChange={handleChange}
                  />

                  <Input
                    label="Total Marks"
                    type="number"
                    name="totalMarks"
                    value={formData.totalMarks}
                    required
                    onChange={handleChange}
                  />

                  <Input
                    label="Passing Marks"
                    type="number"
                    name="passingMarks"
                    value={formData.passingMarks}
                    required
                    onChange={handleChange}
                  />

                  <Input
                    label="Status"
                    as="select"
                    name="status"
                    value={formData.status}
                    options={[
                      { value: 'PUBLISHED', label: 'Published (Active)' },
                      { value: 'DRAFT', label: 'Draft (Hidden)' }
                    ]}
                    onChange={handleChange}
                  />
                </div>

                <Input
                  label="Instructions (One per line)"
                  as="textarea"
                  name="instructions"
                  value={formData.instructions}
                  rows={4}
                  onChange={handleChange}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1.5rem' }}>
                  <Button variant="secondary" onClick={() => navigate('/admin/exams')}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" loading={saving} icon={Save}>
                    Save Changes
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
