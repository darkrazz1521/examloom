import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { panelSpring } from '../../lib/motionPresets';

const isBrowserOffline = (): boolean =>
  typeof navigator !== 'undefined' ? !navigator.onLine : false;

export const OfflineStatusPill: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(isBrowserOffline);

  useEffect(() => {
    setIsOffline(isBrowserOffline());

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const shouldRender = isOffline && isBrowserOffline();

  return (
    <AnimatePresence>
      {shouldRender && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.95 }}
          transition={panelSpring}
          className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#FFFBEB]/95 backdrop-blur-md border border-amber-300 text-[#92400E] shadow-[0_10px_28px_rgba(217,119,6,0.2)] flex items-center gap-2 text-xs font-bold whitespace-nowrap pointer-events-none no-print"
        >
          <WifiOff className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
          <span>Offline — answers saved locally</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
