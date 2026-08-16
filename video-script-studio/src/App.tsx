import React, { useState, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { ProgressBar } from './components/ProgressBar';
import { Step0InputIdea } from './components/Step0InputIdea';
import { Step1Script } from './components/Step1Script';
import { Step2ReferencePrompts } from './components/Step2ReferencePrompts';
import { Step3ScenePrompts } from './components/Step3ScenePrompts';
import { ProjectData, ProductInfo, Step } from './types';
import {
  generateScriptClient,
  refineScriptClient,
  generateReferencePromptsClient,
  generateScenePromptsClient,
  getStoredApiKey,
  saveApiKey,
} from './lib/clientGemini';

const PROJECT_STORAGE_KEY = 'video_script_studio_project';

const loadSavedProject = () => {
  try {
    const saved = localStorage.getItem(PROJECT_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to load saved project state:', e);
  }
  return null;
};

export default function App() {
  const initialSavedRef = useRef(loadSavedProject());
  const initialSaved = initialSavedRef.current;

  const [currentStep, setCurrentStep] = useState<Step>(() => initialSaved?.currentStep ?? 0);
  const [maxStepReached, setMaxStepReached] = useState<Step>(() => initialSaved?.maxStepReached ?? 1);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingStatus, setLoadingStatus] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Custom API key state read from localStorage
  const [customApiKey, setCustomApiKey] = useState<string>(() => getStoredApiKey());

  const handleApiKeyChange = (key: string) => {
    setCustomApiKey(key);
    saveApiKey(key);
    if (key.trim()) {
      setErrorMsg(null);
    }
  };

  const ensureApiKeyOrShowError = (): boolean => {
    return true;
  };

  const progressIntervalRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, []);

  const startLoading = (initialStatus: string) => {
    setIsLoading(true);
    setLoadingProgress(10);
    setLoadingStatus(initialStatus);

    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
    }

    progressIntervalRef.current = setInterval(() => {
      setLoadingProgress((prev) => {
        if (prev >= 92) return prev;
        const diff = Math.max(1, Math.floor((95 - prev) / 6));
        return prev + diff;
      });
    }, 350);
  };

  const updateLoadingStatus = (status: string) => {
    setLoadingStatus(status);
  };

  const stopLoading = () => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setLoadingProgress(100);
    setTimeout(() => {
      setIsLoading(false);
      setLoadingProgress(0);
      setLoadingStatus('');
    }, 350);
  };

  // Raw user idea from Step 0
  const [rawIdea, setRawIdea] = useState<string>(() => initialSaved?.rawIdea ?? '');

  // Core Project State
  const [projectData, setProjectData] = useState<ProjectData>(() => initialSaved?.projectData ?? {
    title: '',
    characters: [],
    scriptNarrative: '',
    scenes: [],
    style: 'Hiện thực',
    aspectRatio: '9:16',
    includeNameTags: false,
    characterReferencePrompt: '',
    characterReferencePromptVi: '',
    individualCharacterPrompts: [],
    environmentPrompts: [],
    scenePrompts: [],
  });

  const [productInfo, setProductInfo] = useState<ProductInfo | null>(() => initialSaved?.productInfo ?? null);
  const [hasProductFlag, setHasProductFlag] = useState<boolean>(() => initialSaved?.hasProductFlag ?? false);

  // Script modified sync tracking
  const [isScriptModifiedAfterGenerate, setIsScriptModifiedAfterGenerate] = useState<boolean>(
    () => initialSaved?.isScriptModifiedAfterGenerate ?? false
  );

  // Auto-save state to localStorage whenever project data or step changes
  useEffect(() => {
    const hasContent = rawIdea || projectData.title || (projectData.scenes && projectData.scenes.length > 0) || currentStep > 0;
    if (hasContent) {
      const dataToSave = {
        currentStep,
        maxStepReached,
        rawIdea,
        projectData,
        productInfo,
        hasProductFlag,
        isScriptModifiedAfterGenerate,
        updatedAt: Date.now(),
      };
      try {
        localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(dataToSave));
      } catch (e) {
        console.warn('Failed to save project state to localStorage:', e);
      }
    }
  }, [
    currentStep,
    maxStepReached,
    rawIdea,
    projectData,
    productInfo,
    hasProductFlag,
    isScriptModifiedAfterGenerate,
  ]);

  const markScriptAsModified = () => {
    if (maxStepReached >= 2) {
      setIsScriptModifiedAfterGenerate(true);
    }
  };

  // Reset to Step 0
  const handleResetProject = () => {
    try {
      localStorage.removeItem(PROJECT_STORAGE_KEY);
    } catch (e) {
      console.warn('Failed to remove saved project from localStorage:', e);
    }
    setCurrentStep(0);
    setMaxStepReached(1);
    setRawIdea('');
    setProjectData({
      title: '',
      characters: [],
      scriptNarrative: '',
      scenes: [],
      style: 'Hiện thực',
      aspectRatio: '9:16',
      characterReferencePrompt: '',
      characterReferencePromptVi: '',
      individualCharacterPrompts: [],
      environmentPrompts: [],
      scenePrompts: [],
    });
    setProductInfo(null);
    setHasProductFlag(false);
    setErrorMsg(null);
    setIsScriptModifiedAfterGenerate(false);
  };

  // Step 0 -> Step 1: Generate Script
  const handleGenerateScript = async (
    idea: string,
    hasProduct: boolean,
    productImage: ProductInfo | null
  ) => {
    if (!ensureApiKeyOrShowError()) return;
    startLoading('Đang gửi ý tưởng tới Gemini AI để khởi tạo kịch bản...');
    setErrorMsg(null);
    setRawIdea(idea);
    setHasProductFlag(hasProduct);
    setProductInfo(productImage);

    const timer = setTimeout(() => {
      updateLoadingStatus('Đang cấu trúc tuyến nhân vật & phân cảnh chi tiết...');
    }, 2500);

    try {
      const data = await generateScriptClient({
        idea,
        hasProduct,
        productImage: productImage?.dataUrl || null,
      });

      setProjectData((prev) => ({
        ...prev,
        title: data.title || 'Dự án Video Script',
        characters: data.characters || [],
        scriptNarrative: data.scriptNarrative || '',
        scenes: data.scenes || [],
        characterReferencePrompt: '',
        individualCharacterPrompts: [],
        environmentPrompts: [],
        scenePrompts: [],
      }));

      setCurrentStep(1);
      setMaxStepReached((prev) => (Math.max(prev, 1) as Step));
      setIsScriptModifiedAfterGenerate(false);
    } catch (err: any) {
      console.error('Error in handleGenerateScript:', err);
      setErrorMsg(err.message || 'Có lỗi xảy ra khi sinh kịch bản. Vui lòng thử lại.');
    } finally {
      clearTimeout(timer);
      stopLoading();
    }
  };

  // Step 1: Regenerate Full Script
  const handleRegenerateFullScript = async () => {
    if (!ensureApiKeyOrShowError()) return;
    startLoading('Đang gọi AI viết lại toàn bộ kịch bản mới...');
    setErrorMsg(null);

    const timer = setTimeout(() => {
      updateLoadingStatus('Đang làm mới cốt truyện & danh sách phân cảnh...');
    }, 2500);

    try {
      const data = await generateScriptClient({
        idea: rawIdea,
        hasProduct: hasProductFlag,
        productImage: productInfo?.dataUrl || null,
        isRegenerate: true,
      });

      setProjectData((prev) => ({
        ...prev,
        title: data.title || prev.title,
        characters: data.characters || [],
        scriptNarrative: data.scriptNarrative || '',
        scenes: data.scenes || [],
        characterReferencePrompt: '',
        individualCharacterPrompts: [],
        environmentPrompts: [],
        scenePrompts: [],
      }));

      markScriptAsModified();
    } catch (err: any) {
      console.error('Error in handleRegenerateFullScript:', err);
      setErrorMsg(err.message || 'Không thể viết lại toàn bộ kịch bản. Vui lòng thử lại.');
    } finally {
      clearTimeout(timer);
      stopLoading();
    }
  };

  // AI Refine Script (Step 1)
  const handleRefineScriptWithAi = async (userRequest: string) => {
    if (!ensureApiKeyOrShowError()) return;
    startLoading('Đang gửi yêu cầu điều chỉnh kịch bản tới AI...');
    setErrorMsg(null);

    const timer = setTimeout(() => {
      updateLoadingStatus('Đang tinh chỉnh kịch bản theo phản hồi...');
    }, 2000);

    try {
      const data = await refineScriptClient({
        currentData: projectData,
        userRequest,
      });

      setProjectData((prev) => ({
        ...prev,
        title: data.title || prev.title,
        characters: data.characters || prev.characters,
        scriptNarrative: data.scriptNarrative || prev.scriptNarrative,
        scenes: data.scenes || prev.scenes,
      }));

      markScriptAsModified();
    } catch (err: any) {
      console.error('Error in handleRefineScriptWithAi:', err);
      setErrorMsg(err.message || 'Không thể điều chỉnh kịch bản.');
    } finally {
      clearTimeout(timer);
      stopLoading();
    }
  };

  // Step 1 -> Step 2: Generate Reference Prompts
  const handleGenerateReferencePrompts = async (
    overrideStyle?: string,
    overrideRatio?: '9:16' | '16:9' | '1:1' | '4:3'
  ) => {
    if (!ensureApiKeyOrShowError()) return;
    startLoading('Đang khởi tạo prompt tham chiếu nhân vật & môi trường...');
    setErrorMsg(null);

    const targetStyle = overrideStyle || projectData.style;
    const targetRatio = overrideRatio || projectData.aspectRatio;

    const timer = setTimeout(() => {
      updateLoadingStatus('Đang chuẩn hóa dạng A-pose, nền trắng & sinh bản dịch song ngữ...');
    }, 2500);

    try {
      const data = await generateReferencePromptsClient({
        characters: projectData.characters,
        scenes: projectData.scenes,
        style: targetStyle,
        aspectRatio: targetRatio,
        includeNameTags: projectData.includeNameTags ?? false,
      });

      setProjectData((prev) => ({
        ...prev,
        style: targetStyle,
        aspectRatio: targetRatio,
        includeNameTags: prev.includeNameTags ?? false,
        characterReferencePrompt: data.characterReferencePrompt || '',
        characterReferencePromptVi: data.characterReferencePromptVi || '',
        individualCharacterPrompts: data.individualCharacterPrompts || [],
        environmentPrompts: data.environmentPrompts || [],
      }));

      setIsScriptModifiedAfterGenerate(false);

      if (currentStep === 1) {
        setCurrentStep(2);
        setMaxStepReached((prev) => (Math.max(prev, 2) as Step));
      }
    } catch (err: any) {
      console.error('Error in handleGenerateReferencePrompts:', err);
      setErrorMsg(err.message || 'Lỗi khi sinh prompt tham chiếu.');
    } finally {
      clearTimeout(timer);
      stopLoading();
    }
  };

  // Step 2 -> Step 3: Generate Scene Prompts
  const handleGenerateScenePrompts = async () => {
    if (!ensureApiKeyOrShowError()) return;
    startLoading('Đang tổng hợp kịch bản & khởi tạo prompt từng cảnh phim...');
    setErrorMsg(null);

    const timer = setTimeout(() => {
      updateLoadingStatus('Đang phân chia Khối A (Ảnh tĩnh) & Khối B (Video chuyển động)...');
    }, 2500);

    try {
      const data = await generateScenePromptsClient({
        scenes: projectData.scenes,
        characters: projectData.characters,
        style: projectData.style,
        aspectRatio: projectData.aspectRatio,
        characterReferencePrompt: projectData.characterReferencePrompt,
        environmentPrompts: projectData.environmentPrompts,
      });

      setProjectData((prev) => ({
        ...prev,
        scenePrompts: data.scenePrompts || [],
      }));

      setIsScriptModifiedAfterGenerate(false);

      setCurrentStep(3);
      setMaxStepReached(3);
    } catch (err: any) {
      console.error('Error in handleGenerateScenePrompts:', err);
      setErrorMsg(err.message || 'Lỗi khi sinh prompt từng cảnh.');
    } finally {
      clearTimeout(timer);
      stopLoading();
    }
  };

  const hasSavedProject = Boolean(
    rawIdea || projectData.title || (projectData.scenes && projectData.scenes.length > 0) || currentStep > 0
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100 font-sans antialiased selection:bg-indigo-500 selection:text-white w-full max-w-full overflow-x-hidden">
      {/* Header */}
      <Header
        currentStep={currentStep}
        onStepClick={(step) => setCurrentStep(step)}
        maxStepReached={maxStepReached}
        customApiKey={customApiKey}
        onApiKeyChange={handleApiKeyChange}
        onResetProject={handleResetProject}
        hasSavedProject={hasSavedProject}
        globalLang={projectData.globalLang || 'vi'}
        onGlobalLangChange={(lang) => setProjectData((prev) => ({ ...prev, globalLang: lang }))}
      />

      {/* Progress Bar under Header */}
      <ProgressBar
        isLoading={isLoading}
        progress={loadingProgress}
        statusText={loadingStatus}
      />

      {/* Main Content Area */}
      <main className="flex-1 transition-all duration-300">
        {/* Global Error Alert Banner */}
        {errorMsg && (
          <div className="max-w-5xl mx-auto mt-4 px-4">
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-300 text-xs font-semibold flex items-center justify-between gap-3 shadow-lg">
              <span>{errorMsg}</span>
              <button
                onClick={() => setErrorMsg(null)}
                className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 rounded-lg text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* Step 0: Input Idea */}
        {currentStep === 0 && (
          <Step0InputIdea
            onGenerateScript={handleGenerateScript}
            isLoading={isLoading}
          />
        )}

        {/* Step 1: Script Review */}
        {currentStep === 1 && (
          <Step1Script
            projectData={projectData}
            onUpdateProjectData={(newData) => {
              setProjectData(newData);
              markScriptAsModified();
            }}
            onRefineWithAi={handleRefineScriptWithAi}
            onRegenerateFullScript={handleRegenerateFullScript}
            onNextStep={() => handleGenerateReferencePrompts()}
            isLoading={isLoading}
          />
        )}

        {/* Step 2: Reference Prompts */}
        {currentStep === 2 && (
          <Step2ReferencePrompts
            projectData={projectData}
            onUpdateProjectData={(newData) => setProjectData(newData)}
            onGenerateReferencePrompts={handleGenerateReferencePrompts}
            onNextStep={handleGenerateScenePrompts}
            onGoToStep1={() => setCurrentStep(1)}
            isScriptModifiedAfterGenerate={isScriptModifiedAfterGenerate}
            isLoading={isLoading}
          />
        )}

        {/* Step 3: Scene Prompts */}
        {currentStep === 3 && (
          <Step3ScenePrompts
            projectData={projectData}
            onUpdateProjectData={(newData) => setProjectData(newData)}
            onResetProject={handleResetProject}
            onGenerateScenePrompts={handleGenerateScenePrompts}
            onGoToStep1={() => setCurrentStep(1)}
            isScriptModifiedAfterGenerate={isScriptModifiedAfterGenerate}
            isLoading={isLoading}
          />
        )}
      </main>

      {/* Footer Status Bar */}
      <footer className="px-3 sm:px-6 py-2 sm:py-3 bg-slate-900 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between items-center gap-2 text-[10px] sm:text-xs text-slate-400 uppercase tracking-wider mt-auto w-full pb-20 sm:pb-3">
        <div className="flex flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="font-semibold text-slate-300">Gemini API Sẵn sàng</span>
          </div>
          <span className="text-slate-700 hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="w-2 h-2 rounded-full bg-indigo-500"></div>
            <span className="font-semibold text-slate-300">Client-side Standalone</span>
          </div>
        </div>
        <p className="text-[9px] sm:text-[10px] text-slate-500 uppercase tracking-widest text-center sm:text-right">
          © 2024 Video Script Studio
        </p>
      </footer>
    </div>
  );
}
