import React from 'react';
import { Printer, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { api } from '../../lib/apiClient';

interface ExportMenuProps {
  attemptId: string;
}

export const ExportMenu: React.FC<ExportMenuProps> = ({ attemptId }) => {
  const handlePrintPdf = () => {
    window.print();
  };

  const handleDownloadCsv = () => {
    const url = api.getExportCsvUrl(attemptId);
    window.open(url, '_blank');
  };

  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 no-print">
      <Button
        variant="outline"
        size="md"
        onClick={handlePrintPdf}
        className="gap-2 min-h-10"
      >
        <Printer className="w-4 h-4 text-[#7E6E82]" />
        <span>Print Scorecard / PDF</span>
      </Button>

      <Button
        variant="outline"
        size="md"
        onClick={handleDownloadCsv}
        className="gap-2 min-h-10"
      >
        <FileSpreadsheet className="w-4 h-4 text-[#0F9D6B]" />
        <span>Export CSV</span>
      </Button>
    </div>
  );
};
