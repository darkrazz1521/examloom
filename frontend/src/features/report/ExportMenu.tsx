import React, { useState } from 'react';
import { Printer, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';

interface ExportMenuProps {
  attemptId: string;
}

export const ExportMenu: React.FC<ExportMenuProps> = ({ attemptId }) => {
  const [isExporting, setIsExporting] = useState(false);

  const handlePrintPdf = () => {
    window.print();
  };

  const handleDownloadCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await api.exportCsvBlob(attemptId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `exam_attempt_${attemptId.slice(0, 8)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 no-print">
      <Button
        variant="outline"
        size="md"
        onClick={handlePrintPdf}
        className="gap-2 min-h-10 rounded-full"
      >
        <Printer className="w-4 h-4 text-[#78716C]" />
        <span>Print Scorecard / PDF</span>
      </Button>

      <Button
        variant="outline"
        size="md"
        onClick={handleDownloadCsv}
        isLoading={isExporting}
        className="gap-2 min-h-10 rounded-full"
      >
        <FileSpreadsheet className="w-4 h-4 text-[#16A34A]" />
        <span>Export CSV</span>
      </Button>
    </div>
  );
};
