import React from 'react';

interface ProgressBarProps {
  isLoading: boolean;
  progress: number;
  statusText: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ isLoading, progress, statusText }) => {
  if (!isLoading) return null;
  return (
    <div className="sticky top-12 sm:top-16 z-30 bg-slate-900/90 backdrop-blur border-b border-slate-800 py-2 sm:py-2.5">
      <div className="max-w-5xl mx-auto px-3 sm:px-6">
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs mb-1.5">
          <span className="font-semibold text-indigo-400 flex items-center gap-1.5 min-w-0">
            <span className="w-3 h-3 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin shrink-0"></span>
            <span className="truncate">{statusText || 'Đang xử lý với Gemini AI...'}</span>
          </span>
          <span className="font-mono text-slate-400 shrink-0">{progress}%</span>
        </div>
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-400 transition-all duration-300"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>
    </div>
  );
};
