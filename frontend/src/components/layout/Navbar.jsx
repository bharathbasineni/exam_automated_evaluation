import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../ui/Badge';
import { LogOut } from 'lucide-react';

export const Navbar = () => {
  const { user, isAuthenticated, isStudent, isFaculty, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      style={{
        backgroundColor: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 90,
        height: 'var(--topbar-height)'
      }}
    >
      <div
        className="app-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '100%'
        }}
      >
        {/* Brand Wordmark */}
        <Link to="/" className="brand-wordmark">
          <div className="brand-icon">E</div>
          <span>Exam Evaluation Engine</span>
        </Link>

        {/* User Navigation & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {isAuthenticated ? (
            <>
              {isStudent && (
                <nav style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <Link
                    to="/student"
                    style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/student/exams"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Exams
                  </Link>
                  <Link
                    to="/student/results"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Results
                  </Link>
                </nav>
              )}

              {isFaculty && (
                <nav style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <Link
                    to="/faculty"
                    style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/faculty/exams"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Exams
                  </Link>
                  <Link
                    to="/faculty/questions"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Question Bank
                  </Link>
                  <Link
                    to="/faculty/assignments"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Assignments
                  </Link>
                  <Link
                    to="/faculty/results"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Results
                  </Link>
                </nav>
              )}

              {isAdmin && (
                <nav style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <Link
                    to="/admin"
                    style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/admin/users"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Users
                  </Link>
                  <Link
                    to="/admin/exams"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Exams
                  </Link>
                  <Link
                    to="/admin/submissions"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Submissions
                  </Link>
                  <Link
                    to="/admin/results"
                    style={{ fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)' }}
                  >
                    Results
                  </Link>
                </nav>
              )}

              {/* User Identity Info */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.625rem',
                  paddingLeft: '0.875rem',
                  borderLeft: '1px solid var(--border)'
                }}
              >
                <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {user?.name || (isAdmin ? 'Admin' : isFaculty ? 'Faculty' : 'Student')}
                  </span>
                  <span style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>
                    {user?.email || (user?.role ? `${user.role} Portal` : 'Portal')}
                  </span>
                </div>

                <Badge variant={isAdmin ? 'danger' : isFaculty ? 'warning' : 'primary'}>
                  {user?.role || (isAdmin ? 'ADMIN' : isFaculty ? 'FACULTY' : 'STUDENT')}
                </Badge>

                <button
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: 'var(--danger)',
                    fontSize: '0.75rem',
                    padding: '0.35rem 0.5rem'
                  }}
                  title="Log out of application"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
