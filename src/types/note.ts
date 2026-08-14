export type ViewMode = 'editor' | 'split' | 'preview';

export type FontFamily = 'sans' | 'serif' | 'mono';

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  deleted: boolean;
  tags: string[];
  shared?: boolean;
}

export interface AISettings {
  providerName: 'nvidia' | 'openrouter' | 'groq' | 'ollama' | 'openai' | 'custom';
  baseUrl: string;
  apiKey?: string;
  chatModel: string;
  fastModel: string;
  codeModel: string;
  embeddingModel: string;
}

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  viewMode: ViewMode;
  fontSize: number;
  lineHeight: number;
  fontFamily: FontFamily;
  wordWrap: boolean;
  showLineNumbers: boolean;
  syncScroll: boolean;
  autoSave: boolean;
  confirmDelete: boolean;
  editorWidthPercent: number; // For resizable split view (default 50)
  ai: AISettings;
}

export type SidebarFilter = 'all' | 'pinned' | 'trash' | { tag: string };

export interface ToastMessage {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  action?: {
    label: string;
    onClick: () => void;
  };
}
