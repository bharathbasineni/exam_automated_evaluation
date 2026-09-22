import React from 'react';

export const Table = ({
  headers = [],
  children,
  className = '',
  minWidth = '600px',
  emptyMessage
}) => {
  return (
    <div className={`table-container ${className}`.trim()}>
      <table className="data-table" style={{ minWidth }}>
        {headers.length > 0 && (
          <thead>
            <tr>
              {headers.map((h, i) => (
                <th
                  key={i}
                  style={
                    typeof h === 'object'
                      ? { textAlign: h.align || 'left', width: h.width }
                      : {}
                  }
                >
                  {typeof h === 'object' ? h.label : h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {children}
        </tbody>
      </table>
      {emptyMessage && (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          {emptyMessage}
        </div>
      )}
    </div>
  );
};
