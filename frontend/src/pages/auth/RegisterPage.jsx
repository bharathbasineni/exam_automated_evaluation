import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';

const NAME_REGEX = /^[a-zA-Z]+(?:[' -][a-zA-Z]+)*$/;
const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
const ID_REGEX = /^[a-zA-Z0-9/_-]+$/;

export const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    studentId: '',
    department: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const [accountType, setAccountType] = useState('STUDENT');
  const { register, registerFaculty } = useAuth();
  const navigate = useNavigate();

  // Password strength calculation
  const calculateStrength = (pwd) => {
    if (!pwd) return { score: 0, label: 'None', color: 'var(--border)' };
    if (pwd.length < 8) return { score: 1, label: 'Weak', color: 'var(--danger)' };

    let score = 1;
    const hasLetters = /[a-zA-Z]/.test(pwd);
    const hasNumbers = /\d/.test(pwd);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pwd);
    const isLong = pwd.length >= 10;

    if (hasLetters && hasNumbers) score = 2;
    if (score === 2 && (hasSpecial || isLong)) score = 3;

    if (score === 3) return { score: 3, label: 'Strong', color: 'var(--success)' };
    if (score === 2) return { score: 2, label: 'Medium', color: 'var(--warning)' };
    return { score: 1, label: 'Weak', color: 'var(--danger)' };
  };

  const strength = calculateStrength(formData.password);

  const validateField = (fieldName, value, allValues = formData) => {
    switch (fieldName) {
      case 'name': {
        const trimmed = (value || '').trim();
        if (!trimmed || trimmed.length < 2 || !NAME_REGEX.test(trimmed)) {
          return 'Please enter a valid name.';
        }
        return '';
      }
      case 'studentId': {
        const trimmed = (value || '').trim();
        const idLabel = accountType === 'FACULTY' ? 'Faculty ID Number' : 'Student ID Number';
        if (!trimmed) {
          return `Please enter your ${idLabel}.`;
        }
        if (trimmed.length < 2 || trimmed.length > 50) {
          return `${idLabel} must be between 2 and 50 characters.`;
        }
        if (!ID_REGEX.test(trimmed)) {
          return `${idLabel} can only contain letters, numbers, hyphens, underscores, and slashes.`;
        }
        return '';
      }
      case 'department': {
        const trimmed = (value || '').trim();
        if (!trimmed) {
          return 'Please enter your department.';
        }
        if (trimmed.toLowerCase() === 'not provided') {
          return "Department cannot be 'Not provided'.";
        }
        if (trimmed.length < 2 || trimmed.length > 100) {
          return 'Department must be between 2 and 100 characters.';
        }
        return '';
      }
      case 'email': {
        const trimmed = (value || '').trim();
        if (!trimmed) {
          return 'Please enter your email address.';
        }
        if (!GMAIL_REGEX.test(trimmed)) {
          return 'Only Gmail addresses ending with @gmail.com are allowed.';
        }
        return '';
      }
      case 'password': {
        if (!value || value.length < 8 || value.trim().length === 0) {
          return 'Password must be at least 8 characters.';
        }
        return '';
      }
      case 'confirmPassword': {
        if (!value || value !== allValues.password) {
          return 'Passwords do not match.';
        }
        return '';
      }
      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextFormData = { ...formData, [name]: value };
    setFormData(nextFormData);

    // Clear server error when editing
    if (serverError) setServerError('');

    if (touched[name]) {
      const fieldError = validateField(name, value, nextFormData);
      setErrors((prev) => ({ ...prev, [name]: fieldError }));
    }

    // If changing password, re-validate confirmPassword if it was touched
    if (name === 'password' && touched.confirmPassword) {
      const confirmErr = validateField('confirmPassword', nextFormData.confirmPassword, nextFormData);
      setErrors((prev) => ({ ...prev, confirmPassword: confirmErr }));
    }
  };

  const handleBlur = (fieldName) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    const fieldError = validateField(fieldName, formData[fieldName], formData);
    setErrors((prev) => ({ ...prev, [fieldName]: fieldError }));
  };

  const validateAll = () => {
    const newErrors = {};
    const fields = ['name', 'studentId', 'department', 'email', 'password', 'confirmPassword'];
    fields.forEach((field) => {
      const err = validateField(field, formData[field], formData);
      if (err) newErrors[field] = err;
    });

    setErrors(newErrors);
    setTouched({
      name: true,
      studentId: true,
      department: true,
      email: true,
      password: true,
      confirmPassword: true
    });
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validateAll()) {
      return;
    }

    setLoading(true);
    try {
      if (accountType === 'FACULTY') {
        await registerFaculty({
          name: formData.name.trim(),
          studentId: formData.studentId.trim(),
          department: formData.department.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          confirmPassword: formData.confirmPassword,
          role: 'FACULTY'
        });
        navigate('/login', {
          state: {
            registeredEmail: formData.email.trim().toLowerCase(),
            successMessage: 'Faculty account created successfully! Please sign in with your credentials.'
          },
          replace: true
        });
      } else {
        await register({
          name: formData.name.trim(),
          studentId: formData.studentId.trim(),
          department: formData.department.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          confirmPassword: formData.confirmPassword,
          role: 'STUDENT'
        });
        navigate('/login', {
          state: {
            registeredEmail: formData.email.trim().toLowerCase(),
            successMessage: 'Account created successfully! Please sign in with your credentials.'
          },
          replace: true
        });
      }
    } catch (err) {
      const msg = err.message || 'Registration failed. Please try again.';
      setServerError(msg);
      const lower = msg.toLowerCase();
      if (lower.includes('email') && (lower.includes('already exists') || lower.includes('already registered'))) {
        setErrors((prev) => ({ ...prev, email: msg }));
      } else if (lower.includes('gmail') || (lower.includes('email') && (lower.includes('allowed') || lower.includes('invalid')))) {
        setErrors((prev) => ({ ...prev, email: msg }));
      } else if (
        (lower.includes('student id') || lower.includes('faculty id') || lower.includes('id number') || lower.includes('identifier')) &&
        (lower.includes('already') || lower.includes('exists'))
      ) {
        setErrors((prev) => ({ ...prev, studentId: msg }));
      }
    } finally {
      setLoading(false);
    }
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
              Create your account
            </h1>
            <p className="page-subtitle" style={{ fontSize: '0.8125rem' }}>
              Register to access the Exam Evaluation Engine examination platform.
            </p>
          </div>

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
            {/* Account Type Selector */}
            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ marginBottom: '0.5rem' }}>
                Account Type
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  padding: '0.25rem',
                  backgroundColor: 'var(--bg-subtle, #f1f5f9)',
                  borderRadius: 'var(--radius-md, 8px)',
                  border: '1px solid var(--border)'
                }}
              >
                <button
                  type="button"
                  id="account-type-student"
                  onClick={() => setAccountType('STUDENT')}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    backgroundColor: accountType === 'STUDENT' ? 'var(--card-bg, #ffffff)' : 'transparent',
                    color: accountType === 'STUDENT' ? 'var(--primary)' : 'var(--text-secondary)',
                    boxShadow: accountType === 'STUDENT' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Student
                </button>
                <button
                  type="button"
                  id="account-type-faculty"
                  onClick={() => setAccountType('FACULTY')}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    backgroundColor: accountType === 'FACULTY' ? 'var(--card-bg, #ffffff)' : 'transparent',
                    color: accountType === 'FACULTY' ? 'var(--primary)' : 'var(--text-secondary)',
                    boxShadow: accountType === 'FACULTY' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Faculty
                </button>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem', display: 'block' }}>
                {accountType === 'FACULTY'
                  ? 'Faculty accounts receive full management access to create and manage exams, questions, and evaluations.'
                  : 'Student accounts have access to take assigned exams and view results.'}
              </span>
            </div>

            {/* 1. Full Name */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-name">
                Full Name
              </label>
              <input
                id="register-name"
                type="text"
                name="name"
                autoComplete="name"
                value={formData.name}
                placeholder="Enter your full name"
                onChange={handleChange}
                onBlur={() => handleBlur('name')}
                className="form-input"
                style={errors.name ? { borderColor: 'var(--danger)' } : {}}
              />
              {errors.name && <span className="form-error">{errors.name}</span>}
            </div>

            {/* 2. Student ID Number / Faculty ID Number */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-studentid">
                {accountType === 'FACULTY' ? 'Faculty ID Number' : 'Student ID Number'}
              </label>
              <input
                id="register-studentid"
                type="text"
                name="studentId"
                autoComplete="off"
                value={formData.studentId}
                placeholder={accountType === 'FACULTY' ? 'e.g., FAC-10293 or EE-FAC-012' : 'e.g., 24CS001 or STU-2024-055'}
                onChange={handleChange}
                onBlur={() => handleBlur('studentId')}
                className="form-input"
                style={errors.studentId ? { borderColor: 'var(--danger)' } : {}}
              />
              {errors.studentId && <span className="form-error">{errors.studentId}</span>}
            </div>

            {/* 3. Department */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-department">
                Department
              </label>
              <input
                id="register-department"
                type="text"
                name="department"
                autoComplete="organization"
                value={formData.department}
                placeholder="e.g., Computer Science and Engineering"
                onChange={handleChange}
                onBlur={() => handleBlur('department')}
                className="form-input"
                style={errors.department ? { borderColor: 'var(--danger)' } : {}}
              />
              {errors.department && <span className="form-error">{errors.department}</span>}
            </div>

            {/* 4. Email Address */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-email">
                Email Address
              </label>
              <input
                id="register-email"
                type="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                placeholder="Enter your Gmail address (e.g., student@gmail.com)"
                onChange={handleChange}
                onBlur={() => handleBlur('email')}
                className="form-input"
                style={errors.email ? { borderColor: 'var(--danger)' } : {}}
              />
              {errors.email ? (
                <span className="form-error">{errors.email}</span>
              ) : (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem', display: 'block' }}>
                  Only @gmail.com addresses are accepted.
                </span>
              )}
            </div>

            {/* 5. Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-password">
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="new-password"
                  value={formData.password}
                  placeholder="Create a password"
                  onChange={handleChange}
                  onBlur={() => handleBlur('password')}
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

              {/* Password strength meter */}
              {formData.password && (
                <div className="password-strength-container">
                  <div className="password-strength-bar">
                    <div
                      className="password-strength-segment"
                      style={{
                        backgroundColor: strength.score >= 1 ? strength.color : 'var(--border)'
                      }}
                    />
                    <div
                      className="password-strength-segment"
                      style={{
                        backgroundColor: strength.score >= 2 ? strength.color : 'var(--border)'
                      }}
                    />
                    <div
                      className="password-strength-segment"
                      style={{
                        backgroundColor: strength.score >= 3 ? strength.color : 'var(--border)'
                      }}
                    />
                  </div>
                  <div className="password-strength-label">
                    <span>Password strength:</span>
                    <strong style={{ color: strength.color }}>{strength.label}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* 6. Confirm Password */}
            <div className="form-group">
              <label className="form-label" htmlFor="register-confirm">
                Confirm Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="register-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  placeholder="Confirm your password"
                  onChange={handleChange}
                  onBlur={() => handleBlur('confirmPassword')}
                  className="form-input"
                  style={{
                    paddingRight: '2.5rem',
                    ...(errors.confirmPassword ? { borderColor: 'var(--danger)' } : {})
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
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
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="form-error">{errors.confirmPassword}</span>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              {accountType === 'FACULTY' ? 'Create Faculty Account' : 'Create Account'}
            </Button>
          </form>

          {/* Navigation link to Login */}
          <div
            style={{
              textAlign: 'center',
              marginTop: '1.25rem',
              fontSize: '0.8125rem',
              color: 'var(--text-secondary)'
            }}
          >
            Already have an account?{' '}
            <Link
              to="/login"
              style={{ color: 'var(--primary)', fontWeight: 600 }}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
