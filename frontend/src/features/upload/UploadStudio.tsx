import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Sparkles, PenTool } from 'lucide-react';
import { useUploadStore } from '../../stores/useUploadStore';
import { UploadDropzone } from './UploadDropzone';
import { ParseStepper } from './ParseStepper';
import { QuestionPreview } from './QuestionPreview';
import { AiQuizGenerator } from './AiQuizGenerator';
import { ManualQuizBuilder } from './ManualQuizBuilder';
import { api } from '../../lib/apiClient';

type StudioTab = 'import' | 'ai' | 'manual';

export const UploadStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<StudioTab>('import');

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

  const tabs: Array<{
    id: StudioTab;
    label: string;
    mobileLabel: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'import', label: 'Import File', mobileLabel: 'Import', icon: Upload },
    { id: 'ai', label: 'AI Quiz Generator', mobileLabel: 'AI Quiz', icon: Sparkles },
    { id: 'manual', label: 'Manual Builder', mobileLabel: 'Manual', icon: PenTool },
  ];

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1917] tracking-tight">
          Quiz Creation &amp; Upload Studio
        </h1>
        <p className="text-sm text-[#57534E]">
          Import existing exam papers, generate custom MCQs with ExamLoom AI, or build questions manually.
        </p>

        {/* Studio Mode Tabs with Shared-Element Spring Sliding Pill */}
        <div className="inline-grid grid-cols-3 gap-1 p-1.5 rounded-2xl bg-[#FFF1E6] border border-orange-100/80 max-w-xl w-full mt-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center justify-center gap-1.5 px-2 sm:px-4 min-h-10 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer z-10 ${
                  isSelected ? 'text-[#EA580C]' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="studio-active-tab"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-white border border-orange-100/80 shadow-[0_2px_10px_rgba(249,115,22,0.14)] -z-10"
                  />
                )}
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Smooth Animated Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'import' && (
          <motion.div
            key="import"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <UploadDropzone
              onFileSelect={handleFileSelect}
              isLoading={isUploading}
            />
            <ParseStepper
              currentStage={parseStep}
              errorMessage={errorMessage}
            />
            {currentExam && parseStep === 'completed' && <QuestionPreview />}
          </motion.div>
        )}

        {activeTab === 'ai' && (
          <motion.div
            key="ai"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <AiQuizGenerator />
          </motion.div>
        )}

        {activeTab === 'manual' && (
          <motion.div
            key="manual"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <ManualQuizBuilder />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
