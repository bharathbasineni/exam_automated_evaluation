import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Menu, User, LogOut } from 'lucide-react';
import { Badge } from '../ui/Badge';

export const Topbar = ({ onToggleSidebar }) => {
  const { user, isFaculty, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header
      style={{
        height: 'var(--topbar-height)',
        backgroundColor: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        padding: '0 1.25rem',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {/* Mobile menu button */}
        <button
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
          className="btn btn-ghost btn-sm"
          style={{ padding: '0.35rem', display: 'none' }}
          id="mobile-sidebar-toggle"
        >
          <Menu size={18} />
        </button>

        {/* Wordmark Logo */}
        <Link to="/" className="brand-wordmark">
          <div className="brand-icon">E</div>
          <span>Exam Evaluation Engine</span>
        </Link>
      </div>

      {/* User Info & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              backgroundColor: 'var(--surface-muted)',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-secondary)'
            }}
          >
            <User size={14} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)' }}>
              {user?.name || (isAdmin ? 'Administrator' : isFaculty ? 'Faculty' : 'Student')}
            </span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {user?.email || (user?.role ? `${user.role} Portal` : 'Portal')}
            </span>
          </div>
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
            gap: '0.4rem',
            color: 'var(--text-secondary)',
            fontSize: '0.8125rem',
            padding: '0.4rem 0.65rem'
          }}
          title="Log out of application"
        >
          <LogOut size={15} style={{ color: 'var(--danger)' }} />
          <span>Logout</span>
        </button>
      </div>
    </header>
  );
};
