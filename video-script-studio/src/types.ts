export type Step = 0 | 1 | 2 | 3;

export interface Character {
  id: string;
  name: string;
  age?: string;
  role?: string;
  appearance: string;
  personality?: string;
}

export interface Scene {
  id: string;
  sceneNumber: number;
  title: string;
  location: string;
  charactersPresent: string[];
  summary: string;
  dialogueAndAction: string;
}

export interface IndividualCharacterPrompt {
  characterId: string;
  characterName: string;
  prompt: string;
  promptVi?: string;
}

export interface EnvironmentPrompt {
  id: string;
  location: string;
  prompt: string;
  promptVi?: string;
}

export interface ScenePrompt {
  sceneNumber: number;
  sceneTitle: string;
  location: string;
  charactersPresent: string[];
  initialFramePrompt: string;
  initialFramePromptVi?: string;
  videoPrompt: string;
  videoPromptVi?: string;
}

export interface ProjectData {
  title: string;
  characters: Character[];
  scriptNarrative: string;
  scenes: Scene[];
  style: string;
  aspectRatio: '9:16' | '16:9' | '1:1' | '4:3';
  characterReferencePrompt: string;
  characterReferencePromptVi?: string;
  individualCharacterPrompts: IndividualCharacterPrompt[];
  environmentPrompts: EnvironmentPrompt[];
  scenePrompts: ScenePrompt[];
  includeNameTags?: boolean;
  globalLang?: 'vi' | 'en';
}

export interface ProductInfo {
  dataUrl: string;
  mimeType?: string;
  name?: string;
}

export interface SampleIdea {
  title: string;
  description: string;
  hasProduct: boolean;
  tag?: string;
  category?: string;
}

export interface VisualStyle {
  id: string;
  name: string;
  description: string;
  preview: string;
}

export interface AspectRatio {
  id: '9:16' | '16:9' | '1:1' | '4:3';
  label: string;
  description: string;
  icon: string;
}

export interface AdvancedPromptConfigState {
  isActiveA: boolean;
  configTextA: string;
  isActiveB: boolean;
  configTextB: string;
}
