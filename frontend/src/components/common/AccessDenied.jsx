import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, ArrowLeft, LogOut, Home } from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export const AccessDenied = ({ allowedRoles = [] }) => {
  const { user, role, isFaculty, isAdmin, isStudent, logout } = useAuth();
  const navigate = useNavigate();

  const handleReturnToDashboard = () => {
    if (isFaculty) {
      navigate('/faculty');
    } else if (isAdmin) {
      navigate('/admin');
    } else if (isStudent) {
      navigate('/student');
    } else {
      navigate('/');
    }
  };

  const handleSwitchAccount = () => {
    logout();
    navigate('/login');
  };

  const formattedRequiredRoles = Array.isArray(allowedRoles) && allowedRoles.length > 0
    ? allowedRoles.join(', ')
    : 'Authorized Personnel Only';

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--background)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem'
      }}
    >
      <div
        className="card"
        style={{
          maxWidth: '520px',
          width: '100%',
          padding: '2.5rem 2rem',
          textAlign: 'center',
          boxShadow: 'var(--shadow-md)',
          border: '1px solid var(--border)'
        }}
      >
        {/* Shield Alert Icon */}
        <div
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            backgroundColor: 'var(--danger-subtle)',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.25rem',
            border: '1px solid var(--danger-border)'
          }}
        >
          <ShieldAlert size={28} />
        </div>

        <div style={{ marginBottom: '0.5rem' }}>
          <Badge variant="danger">403 FORBIDDEN</Badge>
        </div>

        <h1
          style={{
            fontSize: '1.5rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            marginBottom: '0.5rem',
            letterSpacing: '-0.02em'
          }}
        >
          Access Denied
        </h1>

        <p
          style={{
            fontSize: '0.875rem',
            color: 'var(--text-muted)',
            lineHeight: 1.5,
            marginBottom: '1.5rem'
          }}
        >
          You do not have permission to access the requested resource. This area is restricted to accounts with <strong>{formattedRequiredRoles}</strong> privileges.
        </p>

        {/* Current Identity Box */}
        {user && (
          <div
            style={{
              backgroundColor: 'var(--surface-subtle)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '0.875rem 1rem',
              marginBottom: '1.75rem',
              textAlign: 'left',
              fontSize: '0.8125rem'
            }}
          >
            <div style={{ color: 'var(--text-muted)', fontSize: '0.725rem', marginBottom: '0.35rem', fontWeight: 600 }}>
              AUTHENTICATED IDENTITY
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{user.name || 'Candidate'}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{user.email || 'No email provided'}</div>
              </div>
              <Badge variant="primary">{role || 'UNKNOWN'}</Badge>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          <Button
            variant="primary"
            icon={Home}
            onClick={handleReturnToDashboard}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Return to Dashboard
          </Button>

          <Button
            variant="outline"
            icon={LogOut}
            onClick={handleSwitchAccount}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Sign In with Different Account
          </Button>
        </div>
      </div>

      <div style={{ marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        Exam Evaluation Engine • Role-Based Security Gateway
      </div>
    </div>
  );
};
