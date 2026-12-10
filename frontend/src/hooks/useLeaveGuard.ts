import { useEffect } from 'react';

export function useLeaveGuard(isActive: boolean, message: string = 'You have an active exam session. Leaving this page may forfeit your progress.') {
  useEffect(() => {
    if (!isActive) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isActive, message]);
}
