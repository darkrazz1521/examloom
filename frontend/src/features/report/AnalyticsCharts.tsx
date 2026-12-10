import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Card, CardHeader, CardContent } from '../../components/ui/Card';
import { BarChart2 } from 'lucide-react';
import type { ChartCategoryData } from '../../types/exam.types';

interface AnalyticsChartsProps {
  data: ChartCategoryData[];
  totalQuestions: number;
}

const PALETTE_FILLS: Record<string, string> = {
  Correct: '#0F9D6B',
  Wrong: '#DC2658',
  Unattempted: '#9E8FA2',
  Ungraded: '#D97706',
};

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({
  data,
  totalQuestions,
}) => {
  return (
    <Card className="w-full rounded-3xl">
      <CardHeader className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-[#C24178]" />
          <h3 className="font-bold text-sm text-[#1F1722]">
            Performance Breakdown
          </h3>
        </div>
        <span className="text-xs font-medium text-[#7E6E82] tabular-nums">
          Total: {totalQuestions} Questions
        </span>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#524455', fontWeight: 500 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#7E6E82' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.94)',
                  backdropFilter: 'blur(16px)',
                  borderRadius: '14px',
                  border: '1px solid rgba(244, 169, 199, 0.7)',
                  boxShadow: '0 8px 24px rgba(157, 60, 99, 0.12)',
                  color: '#1F1722',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
                cursor={{ fill: 'rgba(194, 65, 120, 0.06)' }}
              />
              <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={PALETTE_FILLS[entry.name] || entry.fill}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
