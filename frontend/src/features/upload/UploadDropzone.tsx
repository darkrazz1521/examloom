import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion } from 'framer-motion';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  FileCheck2,
  AlertCircle,
  Download,
} from 'lucide-react';
import { dropzoneSpring, panelSpring } from '../../lib/motionPresets';
import { Badge } from '../../components/ui/Badge';

interface UploadDropzoneProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  onFileSelect,
  isLoading,
}) => {
  const [dragError, setDragError] = useState<string | null>(null);
  const [justDropped, setJustDropped] = useState(false);

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: any[]) => {
      setDragError(null);
      if (fileRejections.length > 0) {
        const rej = fileRejections[0];
        if (rej.file.size > 20 * 1024 * 1024) {
          setDragError('File exceeds 20 MB size limit.');
        } else {
          setDragError('Only .pdf, .csv, .docx, .pptx, and .txt files are supported.');
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        setJustDropped(true);
        setTimeout(() => setJustDropped(false), 350);
        onFileSelect(acceptedFiles[0]);
      }
    },
    [onFileSelect]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
        '.docx',
      ],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': [
        '.pptx',
      ],
      'text/plain': ['.txt'],
    },
    maxSize: 20 * 1024 * 1024,
    multiple: false,
    disabled: isLoading,
  });

  return (
    <div className="w-full max-w-2xl mx-auto">
      <motion.div
        whileHover={!isLoading ? dropzoneSpring : undefined}
        animate={justDropped ? { scale: [1, 0.985, 1] } : { scale: 1 }}
        transition={panelSpring}
        className="w-full"
      >
        <div
          {...getRootProps()}
          className={`relative flex flex-col items-center justify-center p-6 sm:p-10 rounded-3xl border-2 transition-all cursor-pointer ${
            isDragActive
              ? 'border-solid border-[#FF6B00] bg-[#FFF1E6] ring-4 ring-[#FDBA74]/50 shadow-[0_16px_44px_rgba(249,115,22,0.18)]'
              : 'border-dashed border-[#FDBA74] bg-white hover:border-[#FF6B00] hover:bg-[#FFFBF7] hover:shadow-[0_14px_38px_rgba(249,115,22,0.12)] shadow-[0_10px_30px_rgba(249,115,22,0.08)]'
          } ${isLoading ? 'opacity-65 pointer-events-none' : ''}`}
        >
          <input {...getInputProps()} />

          {/* Floating Upload Icon */}
          <motion.div
            animate={
              isDragActive
                ? { y: -8, scale: 1.1 }
                : { y: [0, -4, 0], scale: 1 }
            }
            transition={
              isDragActive
                ? panelSpring
                : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
            }
            className="w-16 h-16 mb-4 rounded-2xl bg-linear-to-br from-[#FFF1E6] to-white border border-[#FDBA74]/70 flex items-center justify-center text-[#FF6B00] shadow-[0_6px_18px_rgba(249,115,22,0.14)]"
          >
            <UploadCloud className="w-8 h-8" />
          </motion.div>

          <h3 className="text-lg font-bold text-[#1C1917] mb-1 text-center">
            {isDragActive
              ? 'Drop the exam document here'
              : 'Upload Test Document (PDF, CSV, DOCX, PPTX, TXT)'}
          </h3>
          <p className="text-sm text-[#57534E] mb-6 text-center max-w-sm">
            Drag &amp; drop your question bank here, or click to browse. Max size 20 MB.
          </p>

          {/* File Type Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
            <Badge variant="danger" className="flex items-center gap-1.5 py-1 px-3">
              <FileText className="w-3.5 h-3.5 text-[#E11D48]" />
              PDF (.pdf)
            </Badge>
            <Badge variant="success" className="flex items-center gap-1.5 py-1 px-3">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
              CSV (.csv)
            </Badge>
            <Badge variant="info" className="flex items-center gap-1.5 py-1 px-3">
              <FileCheck2 className="w-3.5 h-3.5 text-[#FF6B00]" />
              Word (.docx)
            </Badge>
          </div>

          {dragError && (
            <div className="mt-2 text-xs font-semibold text-[#E11D48] flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFE4E6] border border-rose-200">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {dragError}
            </div>
          )}
        </div>
      </motion.div>

      {/* Sample Templates Section */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-[#78716C]">
        <span>Need a template to test with?</span>
        <a
          href="/sample-templates/sample.csv"
          download="sample_mcq.csv"
          className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-xl font-semibold text-[#EA580C] hover:text-[#C2410C] hover:bg-white transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download Sample CSV
        </a>
      </div>
    </div>
  );
};
