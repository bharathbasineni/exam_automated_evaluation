import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

export const PublicLayout = ({ children, showFooter = true }) => {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <div className="layout-public" style={{ backgroundColor: 'var(--background)' }}>
      {/* Header */}
      <header
        style={{
          height: 'var(--topbar-height)',
          backgroundColor: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 90
        }}
      >
        <div
          className="app-container"
          style={{
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <Link to="/" className="brand-wordmark">
            <div className="brand-icon">E</div>
            <span>Exam Evaluation Engine</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin' : '/student'}
                className="btn btn-primary btn-sm"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1 }}>
        {children}
      </main>

      {/* Footer */}
      {showFooter && (
        <footer
          style={{
            backgroundColor: 'var(--surface)',
            borderTop: '1px solid var(--border)',
            padding: '1.25rem 0',
            marginTop: 'auto'
          }}
        >
          <div
            className="app-container"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              fontSize: '0.75rem',
              color: 'var(--text-muted)'
            }}
          >
            <div>
              <strong>Exam Evaluation Engine</strong> • Distributed Online Examination Platform
            </div>
            <div>
              Academic Course Project • PS012
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};
