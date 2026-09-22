import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Exam Evaluation Engine UI caught an unhandled error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--background, #f8fafc)',
            padding: '2rem'
          }}
        >
          <div
            style={{
              maxWidth: '520px',
              width: '100%',
              backgroundColor: '#ffffff',
              borderRadius: '8px',
              border: '1px solid var(--border, #e2e8f0)',
              padding: '2.5rem',
              textAlign: 'center',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.06)'
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                backgroundColor: 'var(--danger-subtle, #fef2f2)',
                color: 'var(--danger, #dc2626)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1.25rem',
                fontSize: '1.5rem',
                fontWeight: 700
              }}
            >
              !
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary, #0f172a)', marginBottom: '0.5rem' }}>
              Unexpected Page Error
            </h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary, #475569)', marginBottom: '1.5rem', lineHeight: 1.5 }}>
              The portal encountered an error while rendering this view. Your session and saved data remain intact.
            </p>
            {this.state.error?.message && (
              <div
                style={{
                  fontSize: '0.75rem',
                  fontFamily: 'monospace',
                  color: 'var(--danger, #dc2626)',
                  backgroundColor: 'var(--danger-subtle, #fef2f2)',
                  padding: '0.625rem',
                  borderRadius: '4px',
                  marginBottom: '1.5rem',
                  textAlign: 'left',
                  overflowX: 'auto'
                }}
              >
                {this.state.error.message}
              </div>
            )}
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={this.handleReset}
                className="btn btn-primary btn-sm"
                style={{
                  padding: '0.5rem 1.25rem',
                  backgroundColor: '#1e40af',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Reload View
              </button>
              <a
                href="/"
                style={{
                  padding: '0.5rem 1.25rem',
                  backgroundColor: '#f1f5f9',
                  color: '#0f172a',
                  borderRadius: '6px',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center'
                }}
              >
                Return Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
