import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Eye, EyeOff, AlertCircle, Info, CheckCircle2 } from 'lucide-react';

export const LoginPage = () => {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  // Validation & feedback
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [infoMessage, setInfoMessage] = useState(location.state?.successMessage || '');
  const [loading, setLoading] = useState(false);

  // Forgot password modal
  const [showForgotModal, setShowForgotModal] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        newErrors.email = 'Please enter a valid email address.';
      }
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setInfoMessage('');

    if (!validate()) {
      return;
    }

    setLoading(true);
    try {
      const data = await login(email, password);
      const from = location.state?.from?.pathname;
      const role = data.user?.role;
      let defaultDestination = '/student';
      if (role === 'FACULTY') {
        defaultDestination = '/faculty';
      } else if (role === 'ADMIN') {
        defaultDestination = '/admin';
      }

      let destination = defaultDestination;
      if (from) {
        if (role === 'ADMIN' && (from.startsWith('/admin') || from.startsWith('/faculty') || from.startsWith('/student/result'))) {
          destination = from;
        } else if (role === 'FACULTY' && (from.startsWith('/faculty') || from.startsWith('/student/result'))) {
          destination = from;
        } else if (role === 'STUDENT' && from.startsWith('/student')) {
          destination = from;
        }
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (role) => {
    if (role === 'STUDENT') {
      setEmail('student@gmail.com');
      setPassword('password123');
    } else if (role === 'FACULTY') {
      setEmail('faculty@gmail.com');
      setPassword('password123');
    } else {
      setEmail('admin@gmail.com');
      setPassword('adminpassword');
    }
    setErrors({});
    setServerError('');
    setInfoMessage('');
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <Link to="/" className="brand-wordmark" style={{ justifyContent: 'center', marginBottom: '0.35rem' }}>
            <div className="brand-icon">E</div>
            <span style={{ fontSize: '1.35rem' }}>Exam Evaluation Engine</span>
          </Link>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Online Examination Platform
          </div>
        </div>

        {/* Main Card */}
        <div className="auth-card">
          <div style={{ marginBottom: '1.5rem' }}>
            <h1 className="page-title" style={{ fontSize: '1.25rem', marginBottom: '0.25rem' }}>
              Welcome back
            </h1>
            <p className="page-subtitle" style={{ fontSize: '0.8125rem' }}>
              Sign in to continue to your examination dashboard.
            </p>
          </div>

          {infoMessage && (
            <div
              role="status"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'var(--success-subtle)',
                color: 'var(--success)',
                border: '1px solid var(--success-border)',
                padding: '0.65rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8125rem',
                marginBottom: '1.25rem'
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{infoMessage}</span>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                backgroundColor: 'var(--danger-subtle)',
                color: 'var(--danger)',
                border: '1px solid var(--danger-border)',
                padding: '0.65rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.8125rem',
                marginBottom: '1.25rem'
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Email Field */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                placeholder="Enter your email address"
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                className="form-input"
                style={errors.email ? { borderColor: 'var(--danger)' } : {}}
              />
              {errors.email && <span className="form-error">{errors.email}</span>}
            </div>

            {/* Password Field */}
            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  placeholder="Enter your password"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  className="form-input"
                  style={{
                    paddingRight: '2.5rem',
                    ...(errors.password ? { borderColor: 'var(--danger)' } : {})
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.65rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.25rem'
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            {/* Controls row: Remember me & Forgot password */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1.25rem',
                fontSize: '0.8125rem'
              }}
            >
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  cursor: 'pointer',
                  color: 'var(--text-secondary)'
                }}
              >
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={{ cursor: 'pointer', accentColor: 'var(--primary)' }}
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => setShowForgotModal(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--primary)',
                  fontWeight: 500,
                  fontSize: '0.8125rem',
                  padding: 0
                }}
              >
                Forgot password?
              </button>
            </div>

            {/* Sign In Button */}
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              style={{ width: '100%' }}
            >
              Sign In
            </Button>
          </form>

          {/* Navigation link to Register */}
          <div
            style={{
              textAlign: 'center',
              marginTop: '1.25rem',
              fontSize: '0.8125rem',
              color: 'var(--text-secondary)'
            }}
          >
            Don't have an account?{' '}
            <Link
              to="/register"
              style={{ color: 'var(--primary)', fontWeight: 600 }}
            >
              Create an account
            </Link>
          </div>
        </div>

        {/* Subtle Demo Quick Fill Helper */}
        <div
          style={{
            marginTop: '1.25rem',
            padding: '0.75rem 1rem',
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.75rem',
            color: 'var(--text-muted)'
          }}
        >
          <span style={{ fontWeight: 500 }}>Demo credentials:</span>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => fillCredentials('STUDENT')}
              className="btn btn-secondary btn-sm"
              style={{ height: '26px', padding: '0 0.5rem', fontSize: '0.725rem' }}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => fillCredentials('FACULTY')}
              className="btn btn-secondary btn-sm"
              style={{ height: '26px', padding: '0 0.5rem', fontSize: '0.725rem' }}
            >
              Faculty
            </button>
            <button
              type="button"
              onClick={() => fillCredentials('ADMIN')}
              className="btn btn-secondary btn-sm"
              style={{ height: '26px', padding: '0 0.5rem', fontSize: '0.725rem' }}
            >
              Administrator
            </button>
          </div>
        </div>
      </div>

      {/* Forgot Password Informational Dialog */}
      <Modal
        isOpen={showForgotModal}
        onClose={() => setShowForgotModal(false)}
        title="Password Recovery"
        footer={
          <Button variant="primary" size="sm" onClick={() => setShowForgotModal(false)}>
            Dismiss
          </Button>
        }
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: 'var(--info-subtle)',
              color: 'var(--info)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Info size={18} />
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
              Notice
            </p>
            Password recovery will be available after backend authentication is connected. For evaluation, use the demo credentials provided below the sign in card.
          </div>
        </div>
      </Modal>
    </div>
  );
};
