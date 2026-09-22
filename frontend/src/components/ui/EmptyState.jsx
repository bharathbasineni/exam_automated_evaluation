import React from 'react';
import { HelpCircle } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = HelpCircle,
  title = 'No records found',
  description,
  action,
  className = ''
}) => {
  return (
    <div
      className={`card ${className}`.trim()}
      style={{
        padding: '3rem 1.5rem',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          backgroundColor: 'var(--surface-muted)',
          color: 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '0.875rem'
        }}
      >
        <Icon size={22} />
      </div>

      <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
        {title}
      </h4>

      {description && (
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', maxWidth: '380px', marginBottom: action ? '1.25rem' : 0 }}>
          {description}
        </p>
      )}

      {action && <div>{action}</div>}
    </div>
  );
};
