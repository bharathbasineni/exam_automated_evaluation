import React from 'react';

export const Footer = () => {
  return (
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
  );
};
