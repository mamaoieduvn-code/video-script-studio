import React from 'react';
import { Pencil, ArrowRight } from 'lucide-react';

interface BottomBarProps {
  onLeftClick?: () => void;
  onRightClick?: () => void;
  isRightDisabled?: boolean;
  leftText?: string;
  rightText?: string;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  onLeftClick,
  onRightClick,
  isRightDisabled = false,
  leftText = 'Chỉnh sửa kịch bản',
  rightText = 'Tiếp tục bước sau',
}) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 py-2 sm:py-3 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] sm:pb-3 z-30 shadow-[0_-8px_25px_rgba(0,0,0,0.5)]">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        {onLeftClick ? (
          <button
            type="button"
            onClick={onLeftClick}
            className="flex-1 sm:w-52 h-10 sm:h-11 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-300 hover:text-white border border-slate-600/80 font-semibold text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
            <span className="truncate">{leftText}</span>
          </button>
        ) : (
          <div className="flex-1 sm:w-52" />
        )}

        {onRightClick && (
          <button
            type="button"
            onClick={onRightClick}
            disabled={isRightDisabled}
            className="flex-1 sm:w-52 h-10 sm:h-11 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-100 hover:text-white border border-indigo-500/60 hover:border-indigo-400 font-semibold text-xs sm:text-sm shadow-sm hover:shadow-indigo-500/10 transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <span className="truncate">{rightText}</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
};
