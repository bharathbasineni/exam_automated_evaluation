import React from 'react';

export const Card = ({
  title,
  subtitle,
  action,
  children,
  className = '',
  style = {},
  onClick
}) => {
  const hasHeader = title || subtitle || action;

  return (
    <div
      className={`card ${className}`.trim()}
      style={style}
      onClick={onClick}
    >
      {hasHeader && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '1rem',
            marginBottom: '1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid var(--border)'
          }}
        >
          <div>
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {subtitle}
              </p>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
