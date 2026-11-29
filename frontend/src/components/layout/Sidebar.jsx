import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  BookOpen,
  Award,
  FileQuestion,
  Users,
  FileCheck,
  BarChart2,
  User,
  LogOut,
  ShieldCheck,
  Sparkles,
  GraduationCap
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export const Sidebar = ({ isOpen = true, onCloseMobile }) => {
  const { user, isStudent, isFaculty, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const studentLinks = [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/student/exams', label: 'Exams', icon: BookOpen },
    { to: '/student/results', label: 'Results', icon: Award },
    {
      type: 'action',
      label: 'Profile',
      icon: User,
      onClick: () => {
        setIsProfileOpen(true);
        if (onCloseMobile) onCloseMobile();
      }
    }
  ];

  const facultyLinks = [
    { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/faculty/exams', label: 'Manage Exams', icon: BookOpen },
    { to: '/faculty/questions', label: 'Question Bank', icon: FileQuestion },
    { to: '/faculty/ai-generator', label: 'AI Generator', icon: Sparkles },
    { to: '/faculty/students', label: 'Students', icon: GraduationCap },
    { to: '/faculty/assignments', label: 'Assignments', icon: Users },
    { to: '/faculty/results', label: 'Results', icon: BarChart2 },
    {
      type: 'action',
      label: 'Profile',
      icon: User,
      onClick: () => {
        setIsProfileOpen(true);
        if (onCloseMobile) onCloseMobile();
      }
    }
  ];

  const adminLinks = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/exams', label: 'Exams', icon: BookOpen },
    { to: '/admin/ai-generator', label: 'AI Generator', icon: Sparkles },
    { to: '/admin/submissions', label: 'Submissions', icon: FileCheck },
    { to: '/admin/results', label: 'Results', icon: BarChart2 },
    {
      type: 'action',
      label: 'Profile',
      icon: User,
      onClick: () => {
        setIsProfileOpen(true);
        if (onCloseMobile) onCloseMobile();
      }
    }
  ];

  const navLinks = isStudent ? studentLinks : isFaculty ? facultyLinks : isAdmin ? adminLinks : [];

  return (
    <>
      {/* Mobile backdrop if open on mobile */}
      <div
        className={`sidebar-backdrop ${isOpen ? 'active' : ''}`}
        onClick={onCloseMobile}
        style={{
          display: 'none',
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.4)',
          zIndex: 95
        }}
      />

      <aside
        className={`app-sidebar ${isOpen ? 'open' : 'closed'}`}
        style={{
          width: 'var(--sidebar-width)',
          backgroundColor: 'var(--surface)',
          borderRight: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0,
          position: 'sticky',
          top: 'var(--topbar-height)',
          height: 'calc(100vh - var(--topbar-height))',
          zIndex: 96,
          transition: 'transform 0.2s ease, width 0.2s ease'
        }}
      >
        <div style={{ padding: '1rem 0.75rem' }}>
          <div
            style={{
              padding: '0 0.5rem 0.75rem',
              fontSize: '0.675rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: 'var(--text-muted)'
            }}
          >
            {isStudent
              ? 'Student Examination'
              : isFaculty
              ? 'Faculty Portal'
              : isAdmin
              ? 'System Administration'
              : 'Examination Portal'}
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            {navLinks.map((item) => {
              const Icon = item.icon;

              if (item.type === 'action') {
                return (
                  <button
                    key={item.label}
                    onClick={item.onClick}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.625rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.8125rem',
                      fontWeight: 500,
                      color: 'var(--text-secondary)',
                      backgroundColor: 'transparent',
                      border: '1px solid transparent',
                      cursor: 'pointer',
                      width: '100%',
                      textAlign: 'left',
                      transition: 'all 0.12s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--surface-muted)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.625rem',
                    padding: '0.55rem 0.75rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.8125rem',
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                    backgroundColor: isActive ? 'var(--primary-subtle)' : 'transparent',
                    border: `1px solid ${isActive ? 'var(--primary-border)' : 'transparent'}`,
                    transition: 'all 0.12s ease'
                  })}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: Candidate Status & Logout */}
        <div
          style={{
            padding: '0.75rem',
            borderTop: '1px solid var(--border)',
            backgroundColor: 'var(--surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem'
          }}
        >
          <div
            onClick={() => setIsProfileOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              padding: '0.5rem 0.65rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.8125rem',
              color: 'var(--text-secondary)',
              cursor: 'pointer'
            }}
            title="View Profile"
          >
            <User size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2, minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.25rem' }}>
                <span
                  style={{
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    fontSize: '0.8125rem',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {user?.name || (isAdmin ? 'Administrator' : isFaculty ? 'Faculty Member' : 'Student Candidate')}
                </span>
                <Badge variant={isAdmin ? 'danger' : isFaculty ? 'warning' : 'primary'}>
                  {user?.role || (isAdmin ? 'ADMIN' : isFaculty ? 'FACULTY' : 'STUDENT')}
                </Badge>
              </div>
              <span
                style={{
                  fontSize: '0.7rem',
                  color: 'var(--text-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
              >
                {user?.email || (isStudent ? (user?.studentId || user?.identifier || user?.rollNumber || 'Not provided') : isFaculty ? 'Faculty Portal' : 'Admin Portal')}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="btn btn-ghost btn-sm"
            style={{
              width: '100%',
              justifyContent: 'flex-start',
              gap: '0.625rem',
              color: 'var(--danger)',
              fontSize: '0.8125rem',
              padding: '0.5rem 0.65rem'
            }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* User Profile Modal */}
      <Modal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title={isStudent ? 'Candidate Profile' : isFaculty ? 'Faculty Profile' : 'Administrator Profile'}
        footer={
          <Button variant="secondary" size="sm" onClick={() => setIsProfileOpen(false)}>
            Close
          </Button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.875rem',
              paddingBottom: '1rem',
              borderBottom: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary-subtle)',
                border: '1px solid var(--primary-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                fontWeight: 700,
                fontSize: '1rem'
              }}
            >
              {user?.name
                ? user.name
                    .split(' ')
                    .filter(Boolean)
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()
                : (isAdmin ? 'AD' : isFaculty ? 'FA' : 'ST')}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h4 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {user?.name || (isAdmin ? 'Administrator' : isFaculty ? 'Faculty Member' : 'Student Candidate')}
                </h4>
                <Badge variant={isAdmin ? 'danger' : isFaculty ? 'warning' : 'primary'}>
                  {user?.role || 'Active'}
                </Badge>
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {isStudent ? 'Candidate ID: ' : isFaculty ? 'Faculty ID: ' : 'Admin ID: '}
                <strong>{user?.studentId || user?.identifier || user?.rollNumber || user?.id || 'Not provided'}</strong>
              </p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.8125rem' }}>
            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                Department
              </span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {user?.department || 'Not provided'}
              </span>
            </div>

            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                Registered Email
              </span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {user?.email || 'Not provided'}
              </span>
            </div>

            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                System Role
              </span>
              <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {isStudent ? 'Student Candidate' : isFaculty ? 'Faculty Member' : 'System Administrator'}
              </span>
            </div>

            <div>
              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                System Authentication
              </span>
              <span style={{ fontWeight: 600, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                <ShieldCheck size={14} /> Verified {user?.role || 'User'}
              </span>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
};
