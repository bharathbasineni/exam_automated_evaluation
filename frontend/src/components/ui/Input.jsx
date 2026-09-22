import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const Input = ({
  label,
  type = 'text',
  name,
  value,
  placeholder,
  error,
  helperText,
  required = false,
  options = [],
  rows = 3,
  as = 'input', // 'input' | 'textarea' | 'select'
  onChange,
  disabled = false,
  className = '',
  id,
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const inputId = id || name;
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className={`form-group ${className}`.trim()}>
      {label && (
        <label className="form-label" htmlFor={inputId}>
          {label} {required && <span style={{ color: 'var(--danger)' }}>*</span>}
        </label>
      )}

      <div style={{ position: 'relative' }}>
        {as === 'textarea' ? (
          <textarea
            id={inputId}
            name={name}
            value={value}
            rows={rows}
            placeholder={placeholder}
            onChange={onChange}
            disabled={disabled}
            className="form-textarea"
            style={error ? { borderColor: 'var(--danger)' } : {}}
            {...props}
          />
        ) : as === 'select' ? (
          <select
            id={inputId}
            name={name}
            value={value}
            onChange={onChange}
            disabled={disabled}
            className="form-select"
            style={error ? { borderColor: 'var(--danger)' } : {}}
            {...props}
          >
            {options.map((opt, i) => (
              <option key={i} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={inputId}
            name={name}
            type={effectiveType}
            value={value}
            placeholder={placeholder}
            onChange={onChange}
            disabled={disabled}
            className="form-input"
            style={{
              paddingRight: isPassword ? '2.5rem' : '0.75rem',
              ...(error ? { borderColor: 'var(--danger)' } : {})
            }}
            {...props}
          />
        )}

        {isPassword && as === 'input' && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            style={{
              position: 'absolute',
              right: '0.65rem',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              display: 'flex',
              padding: '0.2rem'
            }}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>

      {error ? (
        <span className="form-error">{error}</span>
      ) : helperText ? (
        <span className="form-helper">{helperText}</span>
      ) : null}
    </div>
  );
};
