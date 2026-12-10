import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePwaStore } from '../../stores/usePwaStore';
import { Button } from '../ui/Button';
import { panelSpring } from '../../lib/motionPresets';

interface InstallAppBannerProps {
  className?: string;
}

export const InstallAppBanner: React.FC<InstallAppBannerProps> = ({ className = '' }) => {
  const {
    deferredPrompt,
    isStandalone,
    isIosSafari,
    isDismissed,
    promptInstall,
    dismissBanner,
  } = usePwaStore();
  const [showIosModal, setShowIosModal] = useState(false);

  if (isStandalone || isDismissed) return null;
  if (!deferredPrompt && !isIosSafari) return null;

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={panelSpring}
          className={`rounded-2xl bg-linear-to-r from-[#FFF1E6] via-white to-[#FFF7EF] border border-[#FDBA74]/80 p-3.5 sm:p-4 shadow-[0_8px_24px_rgba(249,115,22,0.12)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${className}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#FF7A18] to-[#F95A00] text-white flex items-center justify-center shadow-sm shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[#1C1917] truncate">
                Install MCQ Exam App
              </p>
              {isIosSafari && !deferredPrompt ? (
                <p className="text-[11px] sm:text-xs text-[#57534E] flex items-center gap-1 flex-wrap">
                  Tap <Share className="w-3 h-3 text-[#FF6B00] inline" />{' '}
                  <span className="font-semibold text-[#1C1917]">Share → Add to Home Screen</span>
                </p>
              ) : (
                <p className="text-[11px] sm:text-xs text-[#57534E]">
                  Launch faster from your home screen with full-screen focus mode.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 ml-auto">
            {deferredPrompt ? (
              <Button
                variant="primary"
                size="sm"
                onClick={() => void promptInstall()}
                className="rounded-full px-4 gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Install App
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowIosModal(true)}
                className="rounded-full px-3.5 gap-1.5"
              >
                <Share className="w-3.5 h-3.5" />
                How to Install
              </Button>
            )}

            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Dismiss install prompt"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#78716C] hover:text-[#1C1917] hover:bg-[#FFF1E6] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Compact iOS Safari Tooltip Modal */}
      <AnimatePresence>
        {showIosModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowIosModal(false)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-[#1C1917]/30 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={panelSpring}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white border border-[#F3E6DC] p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1C1917]">
                  Add MCQ Exam to iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIosModal(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#78716C] hover:bg-[#FFF1E6] cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed flex items-center gap-2 bg-[#FFFBF7] border border-[#F3E6DC] rounded-2xl p-3">
                <Share className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span>Tap Share → Add to Home Screen</span>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
