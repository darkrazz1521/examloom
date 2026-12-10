import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ExamConfigPanel } from './ExamConfigPanel';
import { api } from '../../lib/apiClient';
import { Loader2, AlertCircle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import type { Exam } from '../../types/exam.types';

export const SetupPage: React.FC = () => {
  const { id: examId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [exam, setExam] = useState<Exam | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!examId) return;

    const fetchExam = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await api.getExam(examId);
        setExam(data);
      } catch (err: any) {
        console.error('Failed to load exam:', err);
        setError(err?.response?.data?.detail || 'Exam not found');
      } finally {
        setIsLoading(false);
      }
    };

    fetchExam();
  }, [examId]);

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#FF6B00] mb-2" />
        <p className="text-xs text-[#78716C]">Loading exam configuration...</p>
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 glass-panel rounded-3xl text-center">
        <AlertCircle className="w-10 h-10 text-[#E11D48] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#1C1917] mb-2">Exam Not Found</h2>
        <p className="text-sm text-[#57534E] mb-6">{error || 'Unable to find this exam'}</p>
        <Button variant="primary" className="rounded-full" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  return <ExamConfigPanel exam={exam} />;
};
