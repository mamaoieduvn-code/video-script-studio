import React, { useState, useEffect } from 'react';
import { Sliders, Image as ImageIcon, Video, ChevronUp, ChevronDown } from 'lucide-react';
import { AdvancedPromptConfigState } from '../types';

export type { AdvancedPromptConfigState };

export const ADVANCED_CONFIG_STORAGE_KEY = 'video_script_studio_adv_prompt_config_v3';

export const PLACEHOLDER_CONFIG_A = `💡 Hướng dẫn cấu hình Prompt Ảnh:
< Chèn vào ĐẦU câu (Ví dụ: < Dùng ảnh tham chiếu [REF-01],)
> Chèn vào CUỐI câu (Ví dụ: > tỉ lệ khung hình 9:16, nét căng)
# Tạm ẩn dòng này (Ví dụ: # < phong cách 3D)
(Dòng không có ký tự <, >, # ở đầu sẽ bị BỎ QUA)`;

export const PLACEHOLDER_CONFIG_B = `💡 Hướng dẫn cấu hình Prompt Video:
< Chèn vào ĐẦU câu (Ví dụ: < Dùng video tham chiếu [MOTION-01],)
> Chèn vào CUỐI câu (Ví dụ: > góc quay zoom chậm vào mặt)
# Tạm ẩn dòng này (Ví dụ: # > tốc độ 60fps)
(Dòng không có ký tự <, >, # ở đầu sẽ bị BỎ QUA)`;

export const DEFAULT_ADV_CONFIG: AdvancedPromptConfigState = {
  isActiveA: false,
  configTextA: '',
  isActiveB: false,
  configTextB: '',
};

export const loadAdvancedPromptConfig = (): AdvancedPromptConfigState => {
  try {
    const saved = localStorage.getItem(ADVANCED_CONFIG_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return {
          isActiveA: typeof parsed.isActiveA === 'boolean' ? parsed.isActiveA : false,
          configTextA: typeof parsed.configTextA === 'string' ? parsed.configTextA : '',
          isActiveB: typeof parsed.isActiveB === 'boolean' ? parsed.isActiveB : false,
          configTextB: typeof parsed.configTextB === 'string' ? parsed.configTextB : '',
        };
      }
    }
  } catch (e) {
    console.warn('Failed to load advanced prompt config from localStorage:', e);
  }
  return DEFAULT_ADV_CONFIG;
};

/**
 * Processes raw textarea input into a final prompt string.
 * Rules:
 * - Line starting with '<' -> Insert content after it at the BEGINNING of Prompt (Prefix)
 * - Line starting with '>' -> Insert content after it at the END of Prompt (Suffix)
 * - Line starting with '#' (or '//') -> TEMPORARY HIDE (Ignored)
 * - Line NOT starting with '<', '>', '#' -> IGNORED (Do not insert)
 * Automatically trims '<' and '>' control characters and excess whitespace.
 *
 * @param {string} original - The base prompt from the scene.
 * @param {string} configText - Content from the Advanced Config textarea.
 * @param {boolean} isActive - The state of the block's specific toggle.
 */
export function processAdvancedPrompt(
  original: string,
  configText: string,
  isActive: boolean
): string {
  if (!original) return '';
  if (!isActive || !configText) return original;

  let cleaned = original;
  const hardcodedNegatives = [
    /,\s*no text,\s*no watermark,\s*no logo/gi,
    /,\s*no text,\s*no logo,\s*no watermark/gi,
    /,\s*no text/gi,
    /,\s*no watermark/gi,
    /,\s*no logo/gi,
  ];

  hardcodedNegatives.forEach((pattern) => {
    cleaned = cleaned.replace(pattern, '');
  });
  cleaned = cleaned.trim();

  const lines = configText.split('\n');
  const prefixes: string[] = [];
  const suffixes: string[] = [];

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || /^(\/\/|#)/.test(trimmed)) return; // Ignore empty / comments / hidden lines

    if (trimmed.startsWith('<')) {
      const content = trimmed.substring(1).trim();
      if (content) {
        prefixes.push(content);
      }
    } else if (trimmed.startsWith('>')) {
      const content = trimmed.substring(1).trim();
      if (content) {
        suffixes.push(content);
      }
    }
    // Lines not starting with '<', '>', '#' are skipped (ignored)
  });

  const final = [prefixes.join(' '), cleaned, suffixes.join(' ')]
    .filter(Boolean)
    .join(' ');

  return final.trim();
}

/** Legacy helper compatibility */
export const formatPromptWithPrefixSuffix = (
  rawPrompt: string,
  prefix: string = '',
  suffix: string = ''
): string => {
  if (!rawPrompt) return '';
  const lines: string[] = [];
  if (prefix) lines.push(`< ${prefix.trim()}`);
  if (suffix) lines.push(`> ${suffix.trim()}`);
  return processAdvancedPrompt(rawPrompt, lines.join('\n'), true);
};

interface AdvancedPromptConfigProps {
  config: AdvancedPromptConfigState;
  onChange: (config: AdvancedPromptConfigState) => void;
}

export const AdvancedPromptConfig: React.FC<AdvancedPromptConfigProps> = ({ config, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(ADVANCED_CONFIG_STORAGE_KEY, JSON.stringify(config));
      window.dispatchEvent(new Event('adv_config_updated'));
    } catch (e) {
      console.warn('Failed to save advanced prompt config:', e);
    }
  }, [config]);

  return (
    <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl overflow-hidden shadow-xl transition-all">
      {/* Header Accordion */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="p-3.5 sm:p-5 flex items-center justify-between cursor-pointer hover:bg-slate-700/40 transition-colors select-none"
      >
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Sliders className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-white truncate">
              Cấu hình Prompt Nâng cao
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              Tự động chèn Tiền tố & Hậu tố/Điều cấm vào mọi cảnh ở Tab 3
            </p>
          </div>
        </div>

        <div className="text-slate-400 p-1 shrink-0 ml-auto">
          {isOpen ? <ChevronUp className="w-4 h-4 sm:w-5 sm:h-5" /> : <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5" />}
        </div>
      </div>

      {/* Expanded Dual-Column Grid Layout */}
      {isOpen && (
        <div className="p-4 sm:p-5 border-t border-slate-700/80 bg-slate-900/60">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* KHỐI A — CẤU HÌNH PROMPT ẢNH */}
            <div className="space-y-2 flex flex-col">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 tracking-wider uppercase">
                <ImageIcon className="w-4 h-4 text-indigo-400" />
                <span>KHỐI A — CẤU HÌNH PROMPT ẢNH</span>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/70 rounded-2xl p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-200">
                    Nội dung cấu hình
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                      KÍCH HOẠT
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange({ ...config, isActiveA: !config.isActiveA })}
                      title={config.isActiveA ? 'Tắt cấu hình khối Ảnh' : 'Bật cấu hình khối Ảnh'}
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors relative flex items-center cursor-pointer border ${
                        config.isActiveA
                          ? 'bg-indigo-600 border-indigo-400 shadow-indigo-500/20'
                          : 'bg-slate-700 border-slate-600'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                          config.isActiveA ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={5}
                  value={config.configTextA}
                  onChange={(e) => onChange({ ...config, configTextA: e.target.value })}
                  placeholder={PLACEHOLDER_CONFIG_A}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 font-mono text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 placeholder:leading-relaxed focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 min-h-[140px] resize-y whitespace-pre-wrap leading-relaxed"
                />
              </div>
            </div>

            {/* KHỐI B — CẤU HÌNH PROMPT VIDEO */}
            <div className="space-y-2 flex flex-col">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 tracking-wider uppercase">
                <Video className="w-4 h-4 text-amber-400" />
                <span>KHỐI B — CẤU HÌNH PROMPT VIDEO</span>
              </div>

              <div className="bg-slate-800/80 border border-slate-700/70 rounded-2xl p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-200">
                    Nội dung cấu hình
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
                      KÍCH HOẠT
                    </span>
                    <button
                      type="button"
                      onClick={() => onChange({ ...config, isActiveB: !config.isActiveB })}
                      title={config.isActiveB ? 'Tắt cấu hình khối Video' : 'Bật cấu hình khối Video'}
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors relative flex items-center cursor-pointer border ${
                        config.isActiveB
                          ? 'bg-amber-600 border-amber-400 shadow-amber-500/20'
                          : 'bg-slate-700 border-slate-600'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                          config.isActiveB ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={5}
                  value={config.configTextB}
                  onChange={(e) => onChange({ ...config, configTextB: e.target.value })}
                  placeholder={PLACEHOLDER_CONFIG_B}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 font-mono text-xs sm:text-sm text-slate-200 placeholder:text-slate-500 placeholder:leading-relaxed focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/40 min-h-[140px] resize-y whitespace-pre-wrap leading-relaxed"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
