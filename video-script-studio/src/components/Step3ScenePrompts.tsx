import React, { useState, useRef, useEffect } from 'react';
import { Film, Image as ImageIcon, Video, Copy, Check, RotateCcw, Layers, Sparkles, AlertCircle, CheckCircle2, XCircle, Users, MapPin } from 'lucide-react';
import { PromptCard } from './PromptCard';
import { BottomBar } from './BottomBar';
import {
  AdvancedPromptConfig,
  loadAdvancedPromptConfig,
  processAdvancedPrompt,
  AdvancedPromptConfigState,
} from './AdvancedPromptConfig';
import { ProjectData } from '../types';

interface Step3Props {
  projectData: ProjectData;
  onUpdateProjectData: (newData: ProjectData) => void;
  onResetProject: () => void;
  onGenerateScenePrompts: () => Promise<void>;
  onGoToStep1?: () => void;
  isScriptModifiedAfterGenerate?: boolean;
  isLoading: boolean;
}

interface ToastInfo {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export const Step3ScenePrompts: React.FC<Step3Props> = ({
  projectData,
  onUpdateProjectData,
  onResetProject,
  onGenerateScenePrompts,
  onGoToStep1,
  isScriptModifiedAfterGenerate = false,
  isLoading,
}) => {
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedItemKey, setCopiedItemKey] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastInfo | null>(null);
  const [advConfig, setAdvConfig] = useState<AdvancedPromptConfigState>(loadAdvancedPromptConfig);
  const toastTimerRef = useRef<any>(null);

  useEffect(() => {
    const handleConfigSync = () => {
      setAdvConfig(loadAdvancedPromptConfig());
    };
    window.addEventListener('adv_config_updated', handleConfigSync);
    window.addEventListener('storage', handleConfigSync);
    return () => {
      window.removeEventListener('adv_config_updated', handleConfigSync);
      window.removeEventListener('storage', handleConfigSync);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '-9999px';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textarea);
      return successful;
    } catch (e) {
      console.error('Copy fallback error:', e);
      return false;
    }
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, message });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const triggerCopyFeedback = (key: string) => {
    setCopiedItemKey(key);
    setTimeout(() => {
      setCopiedItemKey(null);
    }, 2000);
  };

  const handleCopyLocationPrompt = async (locationName: string, itemKey: string) => {
    if (!locationName || locationName === 'N/A') {
      showToast('error', `Không tìm thấy prompt môi trường cho: ${locationName || 'N/A'}`);
      return;
    }

    const cleanLoc = locationName.trim().toLowerCase();
    const envPrompts = projectData.environmentPrompts || [];

    const matched =
      envPrompts.find((e) => e.location && e.location.trim().toLowerCase() === cleanLoc) ||
      envPrompts.find(
        (e) =>
          e.location &&
          (e.location.trim().toLowerCase().includes(cleanLoc) ||
            cleanLoc.includes(e.location.trim().toLowerCase()))
      );

    if (matched) {
      const globalLang = projectData.globalLang || 'vi';
      const textToCopy = globalLang === 'vi' ? (matched.promptVi || matched.prompt) : matched.prompt;

      if (textToCopy) {
        const ok = await copyTextToClipboard(textToCopy);
        if (ok) {
          triggerCopyFeedback(itemKey);
        }
      }
    }
  };

  const handleCopyCharacterPrompt = async (charName: string, itemKey: string) => {
    if (!charName) return;

    const cleanName = charName.trim().toLowerCase();
    const indivPrompts = projectData.individualCharacterPrompts || [];

    const matched =
      indivPrompts.find((c) => c.characterName && c.characterName.trim().toLowerCase() === cleanName) ||
      indivPrompts.find(
        (c) =>
          c.characterName &&
          (c.characterName.trim().toLowerCase().includes(cleanName) ||
            cleanName.includes(c.characterName.trim().toLowerCase()))
      );

    if (matched) {
      const globalLang = projectData.globalLang || 'vi';
      const textToCopy = globalLang === 'vi' ? (matched.promptVi || matched.prompt) : matched.prompt;

      if (textToCopy) {
        const ok = await copyTextToClipboard(textToCopy);
        if (ok) {
          triggerCopyFeedback(itemKey);
        }
      }
    }
  };

  const handleCopyGroupRefPrompt = async (itemKey: string) => {
    const globalLang = projectData.globalLang || 'vi';
    const textToCopy = globalLang === 'vi' 
      ? (projectData.characterReferencePromptVi || projectData.characterReferencePrompt)
      : projectData.characterReferencePrompt;

    if (!textToCopy) return;
    const ok = await copyTextToClipboard(textToCopy);
    if (ok) {
      triggerCopyFeedback(itemKey);
    }
  };

  const handleCopyCharactersList = async (charListStr: string, itemKey: string) => {
    if (!charListStr) return;
    const ok = await copyTextToClipboard(charListStr);
    if (ok) {
      triggerCopyFeedback(itemKey);
    }
  };

  // Helper functions to get final formatted prompts with independent block configs
  const getScenePromptA = (sp: any) => {
    const rawEn = sp.initialFramePrompt || '';
    const rawVi = sp.initialFramePromptVi || sp.initialFramePrompt || '';
    return {
      promptText: processAdvancedPrompt(rawEn, advConfig.configTextA, advConfig.isActiveA),
      displayText: processAdvancedPrompt(rawVi, advConfig.configTextA, advConfig.isActiveA),
    };
  };

  const getScenePromptB = (sp: any) => {
    const rawEn = sp.videoPrompt || '';
    const rawVi = sp.videoPromptVi || sp.videoPrompt || '';
    return {
      promptText: processAdvancedPrompt(rawEn, advConfig.configTextB, advConfig.isActiveB),
      displayText: processAdvancedPrompt(rawVi, advConfig.configTextB, advConfig.isActiveB),
    };
  };

  // Combine all video prompts sequentially for UI DISPLAY (Vietnamese)
  const rawVideoPromptsMergedVi = (projectData.scenePrompts || [])
    .map((sp, idx) => {
      const label =
        idx === 0
          ? `[Ảnh tham chiếu 1 — mở đầu | ${sp.sceneTitle}]`
          : `[Ảnh tham chiếu ${sp.sceneNumber} — tiếp nối cảnh trước | ${sp.sceneTitle}]`;
      const rawText = (sp.videoPromptVi || sp.videoPrompt || '').trim();
      return `${label}\n${rawText}`;
    })
    .join('\n\n');

  // Combine all video prompts sequentially for COPY BUTTON (English)
  const rawVideoPromptsMergedEn = (projectData.scenePrompts || [])
    .map((sp, idx) => {
      const label =
        idx === 0
          ? `[Ảnh tham chiếu 1 — mở đầu | ${sp.sceneTitle}]`
          : `[Ảnh tham chiếu ${sp.sceneNumber} — tiếp nối cảnh trước | ${sp.sceneTitle}]`;
      const rawText = (sp.videoPrompt || '').trim();
      return `${label}\n${rawText}`;
    })
    .join('\n\n');

  const allVideoPromptsMergedVi = processAdvancedPrompt(
    rawVideoPromptsMergedVi,
    advConfig.configTextB,
    advConfig.isActiveB
  );

  const allVideoPromptsMergedEn = processAdvancedPrompt(
    rawVideoPromptsMergedEn,
    advConfig.configTextB,
    advConfig.isActiveB
  );

  const handleCopyAllVideoPrompts = async () => {
    try {
      await navigator.clipboard.writeText(allVideoPromptsMergedEn);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch (err) {
      console.error('Failed to copy all video prompts: ', err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-6 px-3 sm:px-6 pb-28 space-y-4 sm:space-y-6 relative">
      {/* Script Modified Warning Banner */}
      {isScriptModifiedAfterGenerate && (
        <div className="p-3.5 sm:p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>⚠️ Kịch bản ở Tab 1 đã thay đổi — nội dung dưới đây có thể chưa cập nhật theo, nhấn 'Tạo lại theo kịch bản mới' nếu cần đồng bộ.</span>
          </div>
          <button
            onClick={onGenerateScenePrompts}
            disabled={isLoading}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs shrink-0 transition-all shadow-md disabled:opacity-50"
          >
            {isLoading ? 'Đang tạo lại...' : 'Tạo lại theo kịch bản mới'}
          </button>
        </div>
      )}

      {/* Advanced Prompt Config Block (Prefix & Suffix / Negative Rules) */}
      <AdvancedPromptConfig config={advConfig} onChange={setAdvConfig} />

      {/* Scene Prompts List */}
      {projectData.scenePrompts && projectData.scenePrompts.length > 0 ? (
        <div className="space-y-5 sm:space-y-6">
          {projectData.scenePrompts.map((sp, idx) => {
            const formattedA = getScenePromptA(sp);
            const formattedB = getScenePromptB(sp);

            return (
              <div
                key={idx}
                className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 sm:p-5 shadow-lg space-y-4 hover:border-slate-600 transition-colors"
              >
                {/* Scene Header with Title (Row 1), Location (Row 2), and Characters/All List (Row 3) */}
                <div className="border-b border-slate-700/80 pb-3 space-y-2.5">
                  {/* Row 1: Title & Badge */}
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-xs sm:text-sm shrink-0">
                      {sp.sceneNumber < 10 ? `0${sp.sceneNumber}` : sp.sceneNumber}
                    </span>
                    <h3 className="font-bold text-slate-100 text-sm sm:text-lg tracking-tight leading-snug">{sp.sceneTitle}</h3>
                  </div>

                  {/* Row 2: Khối Địa điểm độc lập */}
                  <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 sm:px-3 rounded-xl border border-slate-700/60 text-xs sm:text-sm text-slate-300">
                    <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-slate-100 min-w-0">{sp.location || 'N/A'}</span>
                    {sp.location && sp.location !== 'N/A' && (
                      <button
                        onClick={() => handleCopyLocationPrompt(sp.location, `loc_${idx}`)}
                        title={`Sao chép prompt môi trường: ${sp.location}`}
                        className={`p-1 rounded-md transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                          copiedItemKey === `loc_${idx}`
                            ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/50'
                            : 'text-slate-400 hover:text-emerald-400 hover:bg-slate-800'
                        }`}
                      >
                        {copiedItemKey === `loc_${idx}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Row 3: Khối Nhân vật & Ảnh gộp (Dạng danh sách Badge co giãn flex-wrap) */}
                  {(projectData.characterReferencePrompt || (sp.charactersPresent && sp.charactersPresent.length > 0)) && (
                    <div className="flex items-center gap-1.5 bg-slate-900/60 p-2 sm:px-3 rounded-xl border border-slate-700/60 text-xs sm:text-sm text-slate-300">
                      <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-400 shrink-0" />
                      <div className="inline-flex flex-wrap items-center gap-1 min-w-0 flex-1">
                        {/* Mục Ảnh gộp "All" */}
                        {projectData.characterReferencePrompt && (
                          <span className="inline-flex items-center gap-0.5 shrink-0">
                            <span className="font-semibold text-indigo-300">All</span>
                            <button
                              onClick={() => handleCopyGroupRefPrompt(`group_${idx}`)}
                              title="Sao chép prompt ảnh gộp tất cả nhân vật (16:9)"
                              className={`p-1 rounded-md transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                                copiedItemKey === `group_${idx}`
                                  ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/50'
                                  : 'text-indigo-400 hover:text-indigo-200 hover:bg-slate-800'
                              }`}
                            >
                              {copiedItemKey === `group_${idx}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              ) : (
                                <Copy className="w-3.5 h-3.5 shrink-0" />
                              )}
                            </button>
                            {sp.charactersPresent && sp.charactersPresent.length > 0 && (
                              <span className="text-slate-500 mr-0.5 font-normal select-none">,</span>
                            )}
                          </span>
                        )}

                        {/* Danh sách Nhân vật riêng lẻ */}
                        {sp.charactersPresent && sp.charactersPresent.map((charName: string, charIdx: number) => {
                          const charKey = `char_${idx}__${charIdx}`;
                          const isLast = charIdx === sp.charactersPresent.length - 1;
                          return (
                            <span key={charIdx} className="inline-flex items-center gap-0.5 shrink-0 min-w-0">
                              <span className="font-semibold text-purple-300 truncate max-w-[100px] sm:max-w-[140px]" title={charName}>
                                {charName}
                              </span>
                              <button
                                onClick={() => handleCopyCharacterPrompt(charName, charKey)}
                                title={`Sao chép prompt nhân vật: ${charName}`}
                                className={`p-1 rounded-md transition-all flex items-center justify-center shrink-0 cursor-pointer ${
                                  copiedItemKey === charKey
                                    ? 'bg-emerald-600/30 text-emerald-400 border border-emerald-500/50'
                                    : 'text-slate-400 hover:text-purple-300 hover:bg-slate-800'
                                }`}
                              >
                                {copiedItemKey === charKey ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 shrink-0" />
                                )}
                              </button>
                              {!isLast && (
                                <span className="text-slate-500 mr-0.5 font-normal select-none">,</span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Block A & Block B Container (Equal Height Alignment) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {/* Khối A — Prompt ảnh khởi đầu */}
                  <div className="flex flex-col space-y-2 h-full">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-400 uppercase tracking-widest shrink-0">
                      <ImageIcon className="w-4 h-4" />
                      <span>KHỐI A — PROMPT ẢNH KHỞI ĐẦU CẢNH</span>
                    </div>
                    <PromptCard
                      title="Prompt tạo ảnh"
                      promptText={formattedA.promptText}
                      displayText={formattedA.displayText}
                      copyLabel="Sao chép prompt ảnh"
                      className="flex-1"
                      lang={projectData.globalLang || 'vi'}
                      onLangChange={(newLang) => onUpdateProjectData({ ...projectData, globalLang: newLang })}
                    />
                  </div>

                  {/* Khối B — Prompt video */}
                  <div className="flex flex-col space-y-2 h-full">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-amber-400 uppercase tracking-widest shrink-0">
                      <Video className="w-4 h-4" />
                      <span>KHỐI B — PROMPT VIDEO CỦA CẢNH</span>
                    </div>
                    <PromptCard
                      title="Prompt video"
                      promptText={formattedB.promptText}
                      displayText={formattedB.displayText}
                      copyLabel="Sao chép prompt video"
                      className="flex-1"
                      lang={projectData.globalLang || 'vi'}
                      onLangChange={(newLang) => onUpdateProjectData({ ...projectData, globalLang: newLang })}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center text-slate-400 bg-slate-800 border border-slate-700 rounded-2xl shadow-lg">
          Đang tạo bộ prompt cảnh...
        </div>
      )}

      {/* Demo Card Guide Block (Mô phỏng 2 cột giống hệt Card Cảnh) */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 sm:p-5 shadow-lg space-y-4 hover:border-slate-600 transition-colors">
        {/* Header */}
        <div className="border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <h3 className="font-bold text-slate-100 text-sm sm:text-lg tracking-tight leading-snug">
              Hướng dẫn quy trình sử dụng Prompt Cảnh
            </h3>
          </div>
        </div>

        {/* 2 Columns Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* CỘT TRÁI (KHỐI A — PROMPT ẢNH KHỞI ĐẦU CẢNH) */}
          <div className="flex flex-col space-y-2 h-full">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-indigo-400 uppercase tracking-widest shrink-0">
              <ImageIcon className="w-4 h-4" />
              <span>Khối A: Hướng dẫn Prompt Tạo Ảnh</span>
            </div>
            <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-slate-300 space-y-2 flex-1 flex flex-col justify-center leading-relaxed">
              <p>1. Copy prompt này dán vào Midjourney / Flux / Ideogram để tạo 1 tấm ảnh tĩnh chuẩn cho cảnh này.</p>
              <p>2. Lưu tấm ảnh tạo được về máy để làm ảnh tham chiếu đầu vào (Image Input) cho AI Video.</p>
            </div>
          </div>

          {/* CỘT PHẢI (KHỐI B — PROMPT VIDEO CỦA CẢNH) */}
          <div className="flex flex-col space-y-2 h-full">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-amber-400 uppercase tracking-widest shrink-0">
              <Video className="w-4 h-4" />
              <span>Khối B: Hướng dẫn Prompt Tạo Video</span>
            </div>
            <div className="bg-slate-900/90 border border-slate-700/80 rounded-xl p-3.5 sm:p-4 text-xs sm:text-sm text-slate-300 space-y-2 flex-1 flex flex-col justify-center leading-relaxed">
              <p>1. Mở AI Tạo Video (Kling AI, Runway Gen-3, Luma Dream Machine, Vidu...).</p>
              <p>2. Tải tấm ảnh ở Khối A lên làm Ảnh gốc (First Frame / Image-to-Video).</p>
              <p>3. Copy prompt Khối B này dán vào ô mô tả chuyển động/lời thoại để render ra video hoàn chỉnh.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Merged Video Prompts Section */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-5 shadow-lg space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <Layers className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-slate-100 text-base">
            Video đa ảnh tham chiếu (xem liền mạch toàn bộ cảnh)
          </h3>
        </div>

        <PromptCard
          title="Toàn bộ prompt Khối B nối tiếp theo thứ tự"
          subtitle="Dùng để rà soát tính liên tục giữa các cảnh, hoặc dán cho công cụ AI video hỗ trợ nạp nhiều ảnh tham chiếu theo thứ tự"
          promptText={allVideoPromptsMergedEn}
          displayText={allVideoPromptsMergedVi}
          badge="Nối tiếp"
          badgeColor="amber"
          copyLabel="Sao chép toàn bộ"
          lang={projectData.globalLang || 'vi'}
          onLangChange={(newLang) => onUpdateProjectData({ ...projectData, globalLang: newLang })}
        />
      </div>

      {/* Final Reset Button */}
      <div className="pt-4 flex justify-center">
        <button
          onClick={onResetProject}
          className="px-8 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 hover:text-white font-semibold text-sm border border-slate-700 shadow-md flex items-center gap-2 transition-all cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-slate-400" />
          <span>Tạo dự án mới</span>
        </button>
      </div>

      {/* Fixed Bottom Action Bar */}
      <BottomBar
        onLeftClick={onGoToStep1}
        isRightDisabled={true}
      />
    </div>
  );
};
