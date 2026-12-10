import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from './layouts/AppShell';
import { ExamFocusLayout } from './layouts/ExamFocusLayout';
import { HomePage } from '../features/home/HomePage';
import { AuthPage } from '../features/auth/AuthPage';
import { Dashboard } from '../features/dashboard/Dashboard';
import { UploadStudio } from '../features/upload/UploadStudio';
import { SetupPage } from '../features/config/SetupPage';
import { ExamWorkspace } from '../features/exam/ExamWorkspace';
import { ReportDashboard } from '../features/report/ReportDashboard';
import { useAuthStore } from '../stores/useAuthStore';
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

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { isAuthenticated, token } = useAuthStore();

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    if (path === '/') {
      document.title = 'ExamLoom — Turn PDFs, DOCX & CSVs into Timed MCQ Exams';
    } else if (path === '/login') {
      document.title = 'Sign In | ExamLoom';
    } else if (path === '/signup') {
      document.title = 'Create Account | ExamLoom';
    } else if (path === '/dashboard') {
      document.title = 'Exam Library | ExamLoom';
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
        {/* Public Routes */}
        <Route
          path="/"
          element={
            <PageMotionWrapper>
              <HomePage />
            </PageMotionWrapper>
          }
        />
        <Route
          path="/login"
          element={
            <PageMotionWrapper>
              <AuthPage initialMode="login" />
            </PageMotionWrapper>
          }
        />
        <Route
          path="/signup"
          element={
            <PageMotionWrapper>
              <AuthPage initialMode="signup" />
            </PageMotionWrapper>
          }
        />

        {/* Protected Workspace Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppShell>
                <PageMotionWrapper>
                  <Dashboard />
                </PageMotionWrapper>
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/upload"
          element={
            <ProtectedRoute>
              <AppShell>
                <PageMotionWrapper>
                  <UploadStudio />
                </PageMotionWrapper>
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/exams/:id/setup"
          element={
            <ProtectedRoute>
              <AppShell>
                <PageMotionWrapper>
                  <SetupPage />
                </PageMotionWrapper>
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/attempts/:id/report"
          element={
            <ProtectedRoute>
              <AppShell>
                <PageMotionWrapper>
                  <ReportDashboard />
                </PageMotionWrapper>
              </AppShell>
            </ProtectedRoute>
          }
        />

        {/* Protected Live Timed Exam */}
        <Route
          path="/exams/:id/take"
          element={
            <ProtectedRoute>
              <ExamFocusLayout>
                <PageMotionWrapper>
                  <ExamWorkspace />
                </PageMotionWrapper>
              </ExamFocusLayout>
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};
