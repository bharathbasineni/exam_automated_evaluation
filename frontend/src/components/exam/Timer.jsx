import React, { useState, useEffect, useRef } from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

export const Timer = ({ initialMinutes = 30, onTimeExpire, isPaused = false }) => {
  const [secondsLeft, setSecondsLeft] = useState(() => Math.max(0, initialMinutes * 60));
  const hasExpiredRef = useRef(false);

  useEffect(() => {
    // Reset if initialMinutes changes and hasn't started yet
    setSecondsLeft(Math.max(0, initialMinutes * 60));
    hasExpiredRef.current = false;
  }, [initialMinutes]);

  useEffect(() => {
    if (isPaused) return;

    if (secondsLeft <= 0) {
      if (!hasExpiredRef.current) {
        hasExpiredRef.current = true;
        if (onTimeExpire) onTimeExpire();
      }
      return;
    }

    const intervalId = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalId);
          if (!hasExpiredRef.current) {
            hasExpiredRef.current = true;
            if (onTimeExpire) onTimeExpire();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isPaused, secondsLeft, onTimeExpire]);

  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  const formattedTime = hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isLowTime = secondsLeft <= 300 && secondsLeft > 60; // 5 min warning
  const isCritical = secondsLeft <= 60 && secondsLeft > 0; // 1 min critical

  let bg = 'var(--primary-subtle)';
  let color = 'var(--primary)';
  let border = 'var(--primary-border)';

  if (isCritical) {
    bg = 'var(--danger-subtle)';
    color = 'var(--danger)';
    border = 'var(--danger-border)';
  } else if (isLowTime) {
    bg = 'var(--warning-subtle)';
    color = '#92400e';
    border = 'var(--warning-border)';
  }

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        padding: '0.35rem 0.75rem',
        borderRadius: 'var(--radius-md)',
        backgroundColor: bg,
        border: `1px solid ${border}`,
        color: color,
        fontWeight: 700,
        fontSize: '0.9rem',
        fontVariantNumeric: 'tabular-nums',
        transition: 'all 0.2s ease'
      }}
      aria-label={`Time remaining: ${formattedTime}`}
    >
      {isCritical ? (
        <AlertTriangle size={16} />
      ) : (
        <Clock size={16} />
      )}
      <span>{formattedTime}</span>
    </div>
  );
};
