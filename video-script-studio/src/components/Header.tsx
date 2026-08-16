import React, { useState } from 'react';
import { CheckCircle2, Key, X, Trash2 } from 'lucide-react';
import { Step } from '../types';

interface HeaderProps {
  currentStep: Step;
  onStepClick: (step: Step) => void;
  maxStepReached: Step;
  customApiKey: string;
  onApiKeyChange: (key: string) => void;
  onResetProject?: () => void;
  hasSavedProject?: boolean;
  globalLang?: 'vi' | 'en';
  onGlobalLangChange?: (lang: 'vi' | 'en') => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentStep,
  onStepClick,
  maxStepReached,
  customApiKey,
  onApiKeyChange,
  onResetProject,
  hasSavedProject,
  globalLang = 'vi',
  onGlobalLangChange,
}) => {
  const [isKeyPopoverOpen, setIsKeyPopoverOpen] = useState(false);

  const steps = [
    { num: 1 as Step, label: "Kịch bản" },
    { num: 2 as Step, label: "Tham chiếu" },
    { num: 3 as Step, label: "Prompt cảnh" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-slate-100 shadow-md">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-3">
        {/* Top Header Row */}
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo & Title */}
          <div 
            className="flex items-center gap-2 sm:gap-3 cursor-pointer shrink-0 min-w-0" 
            onClick={() => onStepClick(0)}
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white font-black text-xs sm:text-base shadow-md shadow-indigo-500/20 shrink-0">
              VS
            </div>
            <div className="hidden sm:block min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <h1 className="font-bold text-xs sm:text-base text-white tracking-tight truncate">
                  Video Script Studio
                </h1>
                <span className="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 whitespace-nowrap shrink-0">
                  v2.0 Standalone
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden md:block">Chuyển ý tưởng thành bộ Prompt AI Video chuẩn</p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex-1 justify-end flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Position 1: Global Language Toggle Switch */}
            {onGlobalLangChange && (
              <div className="inline-flex items-center bg-slate-800/90 border border-slate-700/90 rounded-xl p-0.5 text-xs font-bold shrink-0 shadow-sm">
                <button
                  type="button"
                  onClick={() => onGlobalLangChange('vi')}
                  title="Chuyển sang Tiếng Việt toàn hệ thống"
                  className={`px-1.5 sm:px-2.5 py-1 rounded-lg transition-all cursor-pointer text-[10px] sm:text-xs shrink-0 ${
                    globalLang === 'vi'
                      ? 'bg-indigo-600 text-white shadow font-black'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  VI
                </button>
                <button
                  type="button"
                  onClick={() => onGlobalLangChange('en')}
                  title="Chuyển sang Tiếng Anh (English) toàn hệ thống"
                  className={`px-1.5 sm:px-2.5 py-1 rounded-lg transition-all cursor-pointer text-[10px] sm:text-xs shrink-0 ${
                    globalLang === 'en'
                      ? 'bg-indigo-600 text-white shadow font-black'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
              </div>
            )}

            {/* Position 2: Badge [🟢 Gemini Direct API 🔑] (Mobile: [🟢 🔑]) */}
            <div className="relative shrink-0">
              <div
                onClick={() => setIsKeyPopoverOpen(!isKeyPopoverOpen)}
                title={customApiKey ? "Đang dùng Gemini API Key tùy chỉnh (Bấm để thay đổi)" : "Cấu hình Gemini API Key tùy chỉnh"}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer select-none hover:bg-emerald-500/20 shadow-sm"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                <span className="whitespace-nowrap hidden sm:inline">Gemini Direct API</span>
                <span className="text-xs shrink-0">🔑</span>
              </div>
            </div>
          </div>
        </div>

        {/* API Key Popover Panel */}
        {isKeyPopoverOpen && (
          <div className="mt-2.5 sm:mt-0 sm:absolute sm:right-6 sm:top-14 w-full sm:w-96 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl p-4 z-50 text-slate-100">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-700">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-xs text-white">Tùy chỉnh Gemini API Key</h3>
                  <p className="text-[10px] text-slate-400">Đã lưu trên trình duyệt này</p>
                </div>
              </div>
              <button
                onClick={() => setIsKeyPopoverOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Nhập Gemini API Key của bạn. Key sẽ được lưu an toàn trên trình duyệt này (localStorage) để sử dụng cho các lần sau.
              </p>

              <div className="relative">
                <input
                  type="text"
                  value={customApiKey}
                  onChange={(e) => onApiKeyChange(e.target.value)}
                  placeholder="Dán Gemini API Key của bạn tại đây..."
                  className="w-full px-3 py-2 pr-8 bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none"
                  autoFocus
                />
                {customApiKey && (
                  <button
                    onClick={() => onApiKeyChange('')}
                    title="Xóa key"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="pt-1 flex items-center justify-between text-[11px]">
                {customApiKey ? (
                  <span className="text-amber-400 font-medium flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    ✓ Đã lưu trên trình duyệt
                  </span>
                ) : (
                  <span className="text-rose-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                    ⚠️ Chưa có API Key
                  </span>
                )}

                <button
                  onClick={() => setIsKeyPopoverOpen(false)}
                  className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium"
                >
                  Xong
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3-Step Stepper Progress Bar */}
        {currentStep > 0 && (
          <nav className="mt-2.5 sm:mt-3 bg-slate-800/90 sm:bg-slate-900/60 px-2 sm:px-4 py-1.5 sm:py-2 rounded-xl border border-slate-700/80">
            <div className="flex items-center justify-between gap-1 sm:gap-2 w-full">
              {steps.map((stepItem, index) => {
                const isActive = currentStep === stepItem.num;
                const isCompleted = maxStepReached > stepItem.num;
                const isAccessible = stepItem.num <= maxStepReached;

                return (
                  <React.Fragment key={stepItem.num}>
                    {index > 0 && (
                      <div className={`flex-1 h-[2px] min-w-[8px] sm:min-w-[16px] transition-colors ${isCompleted || isActive ? 'bg-indigo-500' : 'bg-slate-700'}`} />
                    )}
                    <button
                      onClick={() => isAccessible && onStepClick(stepItem.num)}
                      disabled={!isAccessible}
                      className={`flex items-center gap-1 sm:gap-2 px-1.5 sm:px-3 py-1 rounded-lg text-xs transition-all cursor-pointer ${
                        isActive
                          ? "bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30"
                          : isCompleted
                          ? "text-slate-200 hover:text-white hover:bg-slate-700/60"
                          : "text-slate-500 cursor-not-allowed opacity-50"
                      }`}
                    >
                      <span className={`w-4 h-4 sm:w-5 sm:h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        isActive ? "bg-white/20 text-white" : isCompleted ? "bg-slate-700 text-emerald-400" : "bg-slate-800 text-slate-500"
                      }`}>
                        {isCompleted && !isActive ? <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400" /> : stepItem.num}
                      </span>
                      <span className="text-[10px] sm:text-xs font-semibold whitespace-nowrap">
                        {stepItem.label}
                      </span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};

