import React from 'react';
import { useUploadStore } from '../../stores/useUploadStore';
import { UploadDropzone } from './UploadDropzone';
import { ParseStepper } from './ParseStepper';
import { QuestionPreview } from './QuestionPreview';
import { api } from '../../lib/apiClient';

export const UploadStudio: React.FC = () => {
  const {
    currentExam,
    isUploading,
    parseStep,
    errorMessage,
    setCurrentExam,
    setParseStep,
    setIsUploading,
    setErrorMessage,
  } = useUploadStore();

  const handleFileSelect = async (file: File) => {
    setIsUploading(true);
    setParseStep('uploading');
    setErrorMessage(null);

    try {
      await new Promise((r) => setTimeout(r, 450));

      setParseStep('extracting');
      await new Promise((r) => setTimeout(r, 450));

      setParseStep('detecting_keys');

      const exam = await api.parseFile(file);
      setCurrentExam(exam);
    } catch (err: any) {
      console.error('Upload failed:', err);
      const msg =
        err?.response?.data?.detail ||
        err?.message ||
        'Failed to process and parse the uploaded file. Please verify its format.';
      setErrorMessage(msg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] tracking-tight">
          Upload &amp; Parse Studio
        </h1>
        <p className="text-sm text-[#57534E]">
          Upload your question bank to automatically extract questions, options, and embedded answer keys.
        </p>
      </div>

      {/* Dropzone */}
      <UploadDropzone
        onFileSelect={handleFileSelect}
        isLoading={isUploading}
      />

      {/* Live Stepper */}
      <ParseStepper
        currentStage={parseStep}
        errorMessage={errorMessage}
      />

      {/* Editable Questions Preview */}
      {currentExam && parseStep === 'completed' && <QuestionPreview />}
    </div>
  );
};
