import { useState, useEffect, useRef } from 'react';

interface UseExamTimerProps {
  expiresAt: string | null;
  clockOffsetMs: number;
  onTimeout: () => void;
  isActive: boolean;
}

export function parseIsoDateMs(dateStr: string | null | undefined): number {
  if (!dateStr) return 0;
  let s = dateStr.trim();
  // If ISO string without timezone indicator (no 'Z' and no '+00:00'/'-00:00'), treat as UTC
  if (s.includes('T') && !s.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(s)) {
    s += 'Z';
  }
  return new Date(s).getTime();
}

export function useExamTimer({
  expiresAt,
  clockOffsetMs,
  onTimeout,
  isActive,
}: UseExamTimerProps) {
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  useEffect(() => {
    if (!expiresAt || !isActive) return;

    const expiryTime = parseIsoDateMs(expiresAt);
    if (isNaN(expiryTime) || expiryTime <= 0) return;

    const calculateRemaining = () => {
      const currentServerTime = Date.now() + clockOffsetMs;
      const diff = Math.max(0, expiryTime - currentServerTime);
      return diff;
    };

    const initial = calculateRemaining();
    setRemainingMs(initial);

    // Guard: Only fire timeout if it was genuinely expired (more than 0 expiryTime)
    if (initial <= 0) {
      onTimeoutRef.current();
      return;
    }

    const interval = setInterval(() => {
      const remaining = calculateRemaining();
      setRemainingMs(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        onTimeoutRef.current();
      }
    }, 500);

    return () => clearInterval(interval);
  }, [expiresAt, clockOffsetMs, isActive]);

  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formattedTime =
    hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const isUrgent = totalSeconds < 300 && totalSeconds > 60; // < 5 minutes
  const isCritical = totalSeconds <= 60 && totalSeconds > 0; // < 60 seconds

  return {
    remainingMs,
    totalSeconds,
    formattedTime,
    isUrgent,
    isCritical,
    isExpired: remainingMs <= 0 && !!expiresAt,
  };
}
