import React, { useState, useEffect } from 'react';
import { Palette, Maximize, CheckCircle2, ArrowRight, Users, User, MapPin, AlertCircle, Pencil, RefreshCw, Tag, Check } from 'lucide-react';
import { PromptCard } from './PromptCard';
import { BottomBar } from './BottomBar';
import { ProjectData, IndividualCharacterPrompt } from '../types';
import { VISUAL_STYLES, ASPECT_RATIOS } from '../data/samples';
import { buildGroupCharacterPrompt, removeVietnameseTones, formatIndividualPrompt } from '../lib/clientGemini';
import {
  loadAdvancedPromptConfig,
  processAdvancedPrompt,
  AdvancedPromptConfigState,
} from './AdvancedPromptConfig';

interface Step2Props {
  projectData: ProjectData;
  onUpdateProjectData: (newData: ProjectData) => void;
  onGenerateReferencePrompts: (style: string, aspectRatio: '9:16' | '16:9' | '1:1' | '4:3') => Promise<void>;
  onNextStep: () => void;
  onGoToStep1?: () => void;
  isScriptModifiedAfterGenerate?: boolean;
  isLoading: boolean;
}

export const Step2ReferencePrompts: React.FC<Step2Props> = ({
  projectData,
  onUpdateProjectData,
  onGenerateReferencePrompts,
  onNextStep,
  onGoToStep1,
  isScriptModifiedAfterGenerate = false,
  isLoading,
}) => {
  const [showStyleModal, setShowStyleModal] = useState(false);
  const [showRatioModal, setShowRatioModal] = useState(false);
  const [includeNameTags, setIncludeNameTags] = useState<boolean>(() => projectData.includeNameTags ?? false);
  const [isGroupPromptOutdated, setIsGroupPromptOutdated] = useState<boolean>(false);
  const [advConfig, setAdvConfig] = useState<AdvancedPromptConfigState>(loadAdvancedPromptConfig);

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

  // State for inline editing individual character prompts
  const [editingCharKey, setEditingCharKey] = useState<string | null>(null);
  const [editPromptEn, setEditPromptEn] = useState<string>('');
  const [editPromptVi, setEditPromptVi] = useState<string>('');

  // Check if individual prompts are complete
  const isIndividualComplete =
    projectData.individualCharacterPrompts &&
    projectData.individualCharacterPrompts.length > 0 &&
    projectData.individualCharacterPrompts.length === projectData.characters.length &&
    projectData.individualCharacterPrompts.every((item) => item.prompt && item.prompt.trim().length > 0);

  // Sync includeNameTags state if projectData changes
  useEffect(() => {
    if (projectData.includeNameTags !== undefined && projectData.includeNameTags !== includeNameTags) {
      setIncludeNameTags(projectData.includeNameTags);
    }
  }, [projectData.includeNameTags]);

  // Auto-reformat group prompt if it currently lacks double linebreaks between items
  useEffect(() => {
    if (isIndividualComplete && projectData.characterReferencePromptVi) {
      const hasSingleLineBreakBetweenItems =
        /\n\d+\.\s/i.test(projectData.characterReferencePromptVi) &&
        !/\n\n\d+\.\s/i.test(projectData.characterReferencePromptVi);
      const lacksAnyLinebreak = !projectData.characterReferencePromptVi.includes('\n');

      if (hasSingleLineBreakBetweenItems || lacksAnyLinebreak) {
        const rebuilt = buildGroupCharacterPrompt({
          characters: projectData.characters,
          individualCharacterPrompts: projectData.individualCharacterPrompts,
          style: projectData.style,
          includeNameTags,
        });
        if (rebuilt.promptVi && rebuilt.promptVi !== projectData.characterReferencePromptVi) {
          onUpdateProjectData({
            ...projectData,
            characterReferencePrompt: rebuilt.prompt,
            characterReferencePromptVi: rebuilt.promptVi,
          });
        }
      }
    }
  }, [isIndividualComplete, projectData.characterReferencePromptVi, projectData.characters, projectData.individualCharacterPrompts, projectData.style, includeNameTags]);

  const handleSetGlobalLang = (newLang: 'vi' | 'en') => {
    onUpdateProjectData({
      ...projectData,
      globalLang: newLang,
    });
  };

  // Handle Style Change
  const handleSelectStyle = async (newStyle: string) => {
    setShowStyleModal(false);
    onUpdateProjectData({ ...projectData, style: newStyle });
    await onGenerateReferencePrompts(newStyle, projectData.aspectRatio);
  };

  // Handle Aspect Ratio Change
  const handleSelectRatio = async (newRatio: '9:16' | '16:9' | '1:1' | '4:3') => {
    setShowRatioModal(false);
    onUpdateProjectData({ ...projectData, aspectRatio: newRatio });
    await onGenerateReferencePrompts(projectData.style, newRatio);
  };

  // Helper function to reformat and rebuild Group Reference Prompt
  const reformatGroupPrompt = (
    currentIndPrompts: IndividualCharacterPrompt[],
    nameTagsState: boolean
  ) => {
    return buildGroupCharacterPrompt({
      characters: projectData.characters,
      individualCharacterPrompts: currentIndPrompts,
      style: projectData.style,
      includeNameTags: nameTagsState,
    });
  };

  // Handle Toggle Name Tags
  const handleToggleNameTags = () => {
    const nextVal = !includeNameTags;
    setIncludeNameTags(nextVal);

    // 1. Update text of individual character prompts (IND-REF) using single formatter function
    const updatedIndividual = (projectData.individualCharacterPrompts || []).map((ind, idx) =>
      formatIndividualPrompt(ind, nextVal, idx)
    );

    // 2. Rebuild Group Reference prompt using reformatGroupPrompt
    const rebuilt = reformatGroupPrompt(updatedIndividual, nextVal);

    onUpdateProjectData({
      ...projectData,
      includeNameTags: nextVal,
      individualCharacterPrompts: updatedIndividual,
      characterReferencePrompt: rebuilt.prompt,
      characterReferencePromptVi: rebuilt.promptVi,
    });
    setIsGroupPromptOutdated(false);
  };

  // Handle Manual Rebuild Group Prompt
  const handleRebuildGroupPrompt = () => {
    if (!isIndividualComplete) return;

    const rebuilt = reformatGroupPrompt(
      projectData.individualCharacterPrompts || [],
      includeNameTags
    );

    onUpdateProjectData({
      ...projectData,
      includeNameTags,
      characterReferencePrompt: rebuilt.prompt,
      characterReferencePromptVi: rebuilt.promptVi,
    });
    setIsGroupPromptOutdated(false);
  };

  // Handle Inline Editing of Individual Character Prompt
  const handleStartEditIndividual = (item: IndividualCharacterPrompt, key: string) => {
    setEditingCharKey(key);
    setEditPromptEn(item.prompt || '');
    setEditPromptVi(item.promptVi || '');
  };

  const handleSaveIndividualEdit = (key: string) => {
    const updatedList = (projectData.individualCharacterPrompts || []).map((item, idx) => {
      const itemKey = item.characterId || item.characterName || `char_${idx}`;
      if (itemKey === key) {
        return {
          ...item,
          prompt: editPromptEn,
          promptVi: editPromptVi,
        };
      }
      return item;
    });

    onUpdateProjectData({
      ...projectData,
      individualCharacterPrompts: updatedList,
    });

    setIsGroupPromptOutdated(true); // REQ-6: Warn user that group image prompt needs re-generation
    setEditingCharKey(null);
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-6 px-3 sm:px-6 pb-28 space-y-4 sm:space-y-6">
      {/* Script Modified Warning Banner */}
      {isScriptModifiedAfterGenerate && (
        <div className="p-3.5 sm:p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-amber-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>⚠️ Kịch bản ở Tab 1 đã thay đổi — nội dung dưới đây có thể chưa cập nhật theo, nhấn 'Tạo lại theo kịch bản mới' nếu cần đồng bộ.</span>
          </div>
          <button
            onClick={() => onGenerateReferencePrompts(projectData.style, projectData.aspectRatio)}
            disabled={isLoading}
            className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs shrink-0 transition-all shadow-md disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? 'Đang tạo lại...' : 'Tạo lại theo kịch bản mới'}
          </button>
        </div>
      )}

      {/* Settings Bar (Aspect Ratio & Style) */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3 sm:p-4 shadow-lg flex flex-row items-center divide-x divide-slate-700/80">
        {/* Aspect Ratio selection display (FIRST) */}
        <div className="flex-1 flex items-center gap-2 sm:gap-3 px-1 sm:px-2 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9px] sm:text-[10px] text-slate-400 block font-bold uppercase tracking-wider truncate">TỈ LỆ KHUNG HÌNH</span>
            <span className="text-xs sm:text-sm font-bold text-slate-100 truncate block">{projectData.aspectRatio || "9:16"}</span>
          </div>
          <button
            onClick={() => setShowRatioModal(true)}
            className="ml-auto px-2 sm:px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px] sm:text-xs font-semibold border border-slate-600 transition-colors cursor-pointer shrink-0"
          >
            Đổi
          </button>
        </div>

        {/* Style selection display (SECOND) */}
        <div className="flex-1 flex items-center gap-2 sm:gap-3 px-1 sm:px-2 pl-2.5 sm:pl-4 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9px] sm:text-[10px] text-slate-400 block font-bold uppercase tracking-wider truncate">PHONG CÁCH</span>
            <span className="text-xs sm:text-sm font-bold text-slate-100 truncate block">{projectData.style || "Hiện thực (mặc định)"}</span>
          </div>
          <button
            onClick={() => setShowStyleModal(true)}
            className="ml-auto px-2 sm:px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px] sm:text-xs font-semibold border border-slate-600 transition-colors cursor-pointer shrink-0"
          >
            Đổi
          </button>
        </div>
      </div>

      {/* 1. SECTION 1: PROMPT ẢNH MÔI TRƯỜNG (ENV-REF) - FIRST */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 sm:p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-slate-100 text-base">
                Prompt ảnh môi trường (Environment Reference Prompts)
              </h3>
              <p className="text-xs text-slate-400">
                Mỗi địa điểm duy nhất có 1 prompt bối cảnh: Không người • Không động vật • Đúng phong cách {projectData.style}.
              </p>
            </div>
          </div>
        </div>

        {projectData.environmentPrompts && projectData.environmentPrompts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectData.environmentPrompts.map((envItem, idx) => (
              <div key={envItem.id || idx} className="bg-slate-900/50 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between h-full">
                <PromptCard
                  title={`Địa điểm: ${envItem.location}`}
                  promptText={processAdvancedPrompt(envItem.prompt || '', advConfig.configTextA, advConfig.isActiveA)}
                  displayText={processAdvancedPrompt(envItem.promptVi || envItem.prompt || '', advConfig.configTextA, advConfig.isActiveA)}
                  lang={projectData.globalLang || 'vi'}
                  className="h-full"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-slate-500 text-xs bg-slate-900/50 rounded-xl border border-slate-700">
            Đang khởi tạo prompt môi trường cho các địa điểm trong kịch bản...
          </div>
        )}
      </div>

      {/* 2. SECTION 2: PROMPT ẢNH MẪU RIÊNG CHO TỪNG NHÂN VẬT (IND-REF) - SECOND */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 sm:p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-400" />
            <div>
              <h3 className="font-bold text-slate-100 text-base">
                Prompt ảnh mẫu riêng cho từng nhân vật (Individual Character Prompts)
              </h3>
              <p className="text-xs text-slate-400">
                Prompt tham chiếu tạo hình riêng cho từng nhân vật.
              </p>
            </div>
          </div>

          {/* Single Name Tag toggle in IND-REF Header */}
          <div className="flex items-center gap-3 bg-slate-900/80 px-3.5 py-1.5 rounded-xl border border-slate-700/80 self-start sm:self-auto">
            <Tag className="w-4 h-4 text-indigo-400 shrink-0" />
            <span className="text-xs font-semibold text-slate-200">Gắn nhãn tên dưới chân:</span>
            <button
              type="button"
              onClick={handleToggleNameTags}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                includeNameTags ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  includeNameTags ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-[11px] font-bold text-indigo-300 w-8">{includeNameTags ? 'BẬT' : 'TẮT'}</span>
          </div>
        </div>

        {projectData.individualCharacterPrompts && projectData.individualCharacterPrompts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projectData.individualCharacterPrompts.map((indivItem, idx) => {
              const charKey = indivItem.characterId || indivItem.characterName || `char_${idx}`;
              const isEditing = editingCharKey === charKey;

              return (
                <div key={charKey} className="bg-slate-900/50 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between h-full">
                  {isEditing ? (
                    <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-indigo-500/50">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-indigo-300">Chỉnh sửa prompt: {indivItem.characterName}</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingCharKey(null)}
                            className="px-2.5 py-1 bg-slate-800 text-slate-300 hover:bg-slate-700 rounded-lg text-xs cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            onClick={() => handleSaveIndividualEdit(charKey)}
                            className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Lưu thay đổi</span>
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Prompt tiếng Anh (EN):</label>
                        <textarea
                          value={editPromptEn}
                          onChange={(e) => setEditPromptEn(e.target.value)}
                          rows={3}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Bản dịch tiếng Việt (VI):</label>
                        <textarea
                          value={editPromptVi}
                          onChange={(e) => setEditPromptVi(e.target.value)}
                          rows={2}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  ) : (
                    <PromptCard
                      title={`Nhân vật: ${indivItem.characterName}`}
                      promptText={processAdvancedPrompt(indivItem.prompt || '', advConfig.configTextA, advConfig.isActiveA)}
                      displayText={processAdvancedPrompt(indivItem.promptVi || indivItem.prompt || '', advConfig.configTextA, advConfig.isActiveA)}
                      lang={projectData.globalLang || 'vi'}
                      className="h-full"
                    />
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 text-center text-slate-400 text-xs bg-slate-900/50 rounded-xl border border-slate-700">
            Prompt ảnh riêng cho từng nhân vật sẽ tự động xuất hiện tại đây sau khi sinh prompt tham chiếu.
          </div>
        )}
      </div>

      {/* 3. SECTION 3: TẤT CẢ NHÂN VẬT (ẢNH GỘP THAM CHIẾU - GROUP REFERENCE) - BOTTOM */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 sm:p-5 shadow-lg space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-700/80 pb-3">
          <Users className="w-5 h-5 text-purple-400" />
          <div>
            <h3 className="font-bold text-slate-100 text-base">
              Tất cả nhân vật (Ảnh gộp tham chiếu - Group Reference)
            </h3>
            <p className="text-xs text-slate-400">
              Tổng hợp từ prompt riêng của tất cả nhân vật. Khung ngang dàn hàng ngang nguyên mẫu.
            </p>
          </div>
        </div>

        {/* REQ-6 Warning Banner when an individual prompt was modified */}
        {isGroupPromptOutdated && (
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 shadow-md">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Dữ liệu nhân vật đã thay đổi, nên tạo lại ảnh gộp.</span>
            </div>
            <button
              onClick={handleRebuildGroupPrompt}
              disabled={!isIndividualComplete}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs shrink-0 transition-all shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tạo lại ảnh gộp</span>
            </button>
          </div>
        )}

        <PromptCard
          title="Tất cả nhân vật (Ảnh gộp tham chiếu)"
          promptText={processAdvancedPrompt(projectData.characterReferencePrompt || "Đang khởi tạo prompt nhân vật...", advConfig.configTextA, advConfig.isActiveA)}
          displayText={processAdvancedPrompt(projectData.characterReferencePromptVi || '', advConfig.configTextA, advConfig.isActiveA)}
          lang={projectData.globalLang || 'vi'}
        />

        {/* REQ-1 Muted Note */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-slate-400 text-xs italic bg-slate-900/40 p-3 rounded-xl border border-slate-700/50">
          <span>* Ảnh nhóm nhiều người luôn dùng 16:9, không theo tỉ lệ đã chọn ở trên.</span>

          {/* REQ-5 Disabled button check and helper message */}
          {!isIndividualComplete ? (
            <span className="text-amber-400/90 font-medium not-italic text-[11px] bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              ⚠️ Cần đủ prompt riêng từng nhân vật trước khi gộp
            </span>
          ) : (
            <button
              onClick={handleRebuildGroupPrompt}
              className="px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold rounded-lg text-xs not-italic transition-all flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Cập nhật / Tạo lại ảnh gộp</span>
            </button>
          )}
        </div>
      </div>

      {/* Modal Change Style */}
      {showStyleModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-100 text-base">Chọn phong cách hình ảnh</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto p-1">
              {VISUAL_STYLES.map((styleOpt) => (
                <button
                  key={styleOpt.id}
                  onClick={() => handleSelectStyle(styleOpt.id)}
                  className={`text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                    projectData.style === styleOpt.id
                      ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300 font-bold'
                      : 'bg-slate-900/50 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="font-semibold mb-0.5">{styleOpt.name}</div>
                  <div className="text-[10px] text-slate-400 line-clamp-1">{styleOpt.promptTag}</div>
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowStyleModal(false)}
                className="px-4 py-2 bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Change Aspect Ratio */}
      {showRatioModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-100 text-base">Chọn tỉ lệ khung hình</h3>
            <div className="space-y-2">
              {ASPECT_RATIOS.map((ratioOpt) => (
                <button
                  key={ratioOpt.value}
                  onClick={() => handleSelectRatio(ratioOpt.value as any)}
                  className={`w-full text-left p-3 rounded-xl border text-xs transition-all cursor-pointer flex items-center justify-between ${
                    projectData.aspectRatio === ratioOpt.value
                      ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300 font-bold'
                      : 'bg-slate-900/50 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div>
                    <div className="font-semibold">{ratioOpt.label}</div>
                    <div className="text-[10px] text-slate-400">{ratioOpt.desc}</div>
                  </div>
                  {projectData.aspectRatio === ratioOpt.value && (
                    <CheckCircle2 className="w-4 h-4 text-indigo-400" />
                  )}
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setShowRatioModal(false)}
                className="px-4 py-2 bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Action Bar */}
      <BottomBar
        onLeftClick={onGoToStep1}
        onRightClick={onNextStep}
        isRightDisabled={isLoading}
      />
    </div>
  );
};
