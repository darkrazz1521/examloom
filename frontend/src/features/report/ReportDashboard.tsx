import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ScoreHeroCard } from './ScoreHeroCard';
import { AnalyticsCharts } from './AnalyticsCharts';
import { QuestionReview } from './QuestionReview';
import { ExportMenu } from './ExportMenu';
import { Button } from '../../components/ui/Button';
import { Home, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { api } from '../../lib/apiClient';
import type { FullReportResponse } from '../../types/exam.types';

export const ReportDashboard: React.FC = () => {
  const { id: attemptId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<FullReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;

    const fetchReport = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await api.getReport(attemptId);
        setReport(data);
      } catch (err: any) {
        console.error('Failed to load report:', err);
        setError(
          err?.response?.data?.detail || 'Failed to load test report. Please check the ID.'
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchReport();
  }, [attemptId]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#FF6B00] mb-3" />
        <p className="text-sm text-[#57534E] font-medium">
          Generating post-test diagnostic analytics...
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 glass-panel rounded-3xl text-center">
        <AlertCircle className="w-10 h-10 text-[#E11D48] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#1C1917] mb-2">
          Unable to Load Report
        </h2>
        <p className="text-sm text-[#57534E] mb-6">{error || 'Report not found'}</p>
        <Button variant="primary" className="rounded-full" onClick={() => navigate('/dashboard')}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 no-print">
        <Button
          variant="outline"
          size="md"
          onClick={() => navigate('/dashboard')}
          className="gap-2 min-h-10 rounded-full"
        >
          <Home className="w-4 h-4 text-[#FF6B00]" />
          Back to Dashboard
        </Button>

        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2.5">
          <ExportMenu attemptId={report.attempt_id} />
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate(`/exams/${report.exam_id}/setup`)}
            className="gap-2 min-h-10 rounded-full"
          >
            <RefreshCw className="w-4 h-4" />
            Retake Exam
          </Button>
        </div>
      </div>

      {/* Hero Score Band */}
      <ScoreHeroCard report={report} />

      {/* Performance Analytics Chart */}
      <AnalyticsCharts
        data={report.distribution_chart}
        totalQuestions={report.total_questions}
      />

      {/* Detailed Question Review with Side-by-Side Diffs */}
      <QuestionReview questions={report.questions} examTitle={report.exam_title} />
    </div>
  );
};
