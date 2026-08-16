import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface PromptCardProps {
  title: string;
  subtitle?: string;
  promptText: string;
  displayText?: string;
  badge?: string;
  badgeColor?: 'purple' | 'blue' | 'emerald' | 'amber' | 'indigo';
  className?: string;
  copyLabel?: string;
  lang?: 'vi' | 'en';
  onLangChange?: (newLang: 'vi' | 'en') => void;
  showLangToggle?: boolean;
}

export const PromptCard: React.FC<PromptCardProps> = ({
  title,
  subtitle,
  promptText,
  displayText,
  badge,
  badgeColor = 'purple',
  className = '',
  copyLabel = 'Sao chép prompt',
  lang,
  onLangChange,
  showLangToggle = false,
}) => {
  const [internalLang, setInternalLang] = useState<'vi' | 'en'>('vi');
  const [copied, setCopied] = useState(false);

  const activeLang = lang !== undefined ? lang : internalLang;

  const handleLangChange = (selectedLang: 'vi' | 'en') => {
    if (onLangChange) {
      onLangChange(selectedLang);
    } else {
      setInternalLang(selectedLang);
    }
  };

  const handleCopy = async () => {
    const textToCopy = currentText || promptText;
    if (!textToCopy) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(textToCopy);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = textToCopy;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.top = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const badgeColors: Record<string, string> = {
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  };

  const currentText = activeLang === 'vi' ? (displayText || promptText) : promptText;

  return (
    <div className={`bg-slate-800 border border-slate-700 rounded-2xl p-3 sm:p-4 shadow-lg transition-all hover:border-slate-600 flex flex-col justify-between ${className}`}>
      <div className={`flex flex-col gap-1.5 ${subtitle || badge ? 'mb-2 pb-2' : 'mb-1.5 pb-1.5'} border-b border-slate-700/80 shrink-0`}>
        {/* Row 1: 2-Column Header - Title on left (full wrap), Copy button on right */}
        <div className="flex items-start justify-between gap-2 w-full">
          {/* Left Column: Title + Badge */}
          <div className="flex-1 min-w-0 pr-1 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
            <h4 className="font-bold text-slate-100 text-xs sm:text-sm leading-snug break-words">{title}</h4>
            {badge && (
              <span className={`inline-block self-start sm:self-auto px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold uppercase tracking-wider border shrink-0 ${badgeColors[badgeColor] || badgeColors.purple}`}>
                {badge}
              </span>
            )}
          </div>

          {/* Right Column: Copy Button (and optional VI/EN Toggle if showLangToggle is true) */}
          <div className="flex items-center gap-1 shrink-0 ml-auto self-start">
            {showLangToggle && (
              <div className="inline-flex items-center bg-slate-900 border border-slate-700/80 rounded-lg p-0.5 text-[10px] sm:text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => handleLangChange('vi')}
                  className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded transition-all cursor-pointer ${
                    activeLang === 'vi'
                      ? 'bg-indigo-600 text-white shadow-sm font-extrabold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  VI
                </button>
                <button
                  type="button"
                  onClick={() => handleLangChange('en')}
                  className={`px-1.5 sm:px-2 py-0.5 sm:py-1 rounded transition-all cursor-pointer ${
                    activeLang === 'en'
                      ? 'bg-indigo-600 text-white shadow-sm font-extrabold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  EN
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopy}
              title={activeLang === 'vi' ? 'Sao chép prompt' : 'Copy prompt'}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer p-0 ${
                copied
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30 border border-emerald-500/50'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Row 2: Subtitle */}
        {subtitle && <p className="text-[11px] sm:text-xs text-slate-400 font-normal leading-snug">{subtitle}</p>}
      </div>

      <div className="p-2.5 sm:p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-wrap select-all max-h-52 sm:max-h-60 overflow-y-auto flex-1 mt-1">
        {currentText}
      </div>
    </div>
  );
};
