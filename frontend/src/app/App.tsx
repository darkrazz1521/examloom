import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AppRoutes } from './router';
import { OfflineStatusPill } from '../components/ui/OfflineStatusPill';
import { usePwaStore } from '../stores/usePwaStore';

export const App: React.FC = () => {
  const initListeners = usePwaStore((s) => s.initListeners);

  useEffect(() => {
    initListeners();
  }, [initListeners]);

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppRoutes />
        <OfflineStatusPill />
      </BrowserRouter>
    </MotionConfig>
  );
};

export default App;
