import React from 'react';

export const Badge = ({
  children,
  variant = 'primary', // 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'review'
  icon: Icon,
  className = '',
  style = {}
}) => {
  return (
    <span className={`badge badge-${variant} ${className}`.trim()} style={style}>
      {Icon && <Icon size={12} />}
      <span>{children}</span>
    </span>
  );
};
