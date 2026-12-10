import React, { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from './layouts/AppShell';
import { ExamFocusLayout } from './layouts/ExamFocusLayout';
import { Dashboard } from '../features/dashboard/Dashboard';
import { UploadStudio } from '../features/upload/UploadStudio';
import { SetupPage } from '../features/config/SetupPage';
import { ExamWorkspace } from '../features/exam/ExamWorkspace';
import { ReportDashboard } from '../features/report/ReportDashboard';
import { pageTransitionVariants } from '../lib/motionPresets';

const PageMotionWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    variants={pageTransitionVariants}
    initial="initial"
    animate="animate"
    exit="exit"
  >
    {children}
  </motion.div>
);

export const AppRoutes: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    if (path === '/') {
      document.title = 'ExamLoom — Turn PDFs, DOCX & CSVs into Timed MCQ Exams';
    } else if (path === '/upload') {
      document.title = 'Upload & Parse Studio | ExamLoom';
    } else if (path.endsWith('/setup')) {
      document.title = 'Configure Exam | ExamLoom';
    } else if (path.endsWith('/take')) {
      document.title = 'Live Exam Session | ExamLoom';
    } else if (path.endsWith('/report')) {
      document.title = 'Diagnostic Report | ExamLoom';
    } else {
      document.title = 'ExamLoom';
    }
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        {/* General Screens within AppShell */}
        <Route
          path="/"
          element={
            <AppShell>
              <PageMotionWrapper>
                <Dashboard />
              </PageMotionWrapper>
            </AppShell>
          }
        />
        <Route
          path="/upload"
          element={
            <AppShell>
              <PageMotionWrapper>
                <UploadStudio />
              </PageMotionWrapper>
            </AppShell>
          }
        />
        <Route
          path="/exams/:id/setup"
          element={
            <AppShell>
              <PageMotionWrapper>
                <SetupPage />
              </PageMotionWrapper>
            </AppShell>
          }
        />
        <Route
          path="/attempts/:id/report"
          element={
            <AppShell>
              <PageMotionWrapper>
                <ReportDashboard />
              </PageMotionWrapper>
            </AppShell>
          }
        />

        {/* Live Timed Exam within Distraction-Free Frame */}
        <Route
          path="/exams/:id/take"
          element={
            <ExamFocusLayout>
              <PageMotionWrapper>
                <ExamWorkspace />
              </PageMotionWrapper>
            </ExamFocusLayout>
          }
        />
      </Routes>
    </AnimatePresence>
  );
};
