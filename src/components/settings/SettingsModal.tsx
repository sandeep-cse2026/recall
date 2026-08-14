import React, { useRef, useState, useEffect } from 'react';
import { Settings, FontFamily, AISettings } from '../../types/note';
import {
  X,
  Sun,
  Moon,
  Monitor,
  Archive,
  Upload,
  Sparkles,
  Bot,
  Key,
  Globe,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Cpu,
  Layers,
  Code2,
  Search,
} from 'lucide-react';
import { exportAllNotesAsZIP, importMarkdownFiles } from '../../lib/exportImport';
import { Note } from '../../types/note';
import { aiClient } from '../../lib/aiClient';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: Settings;
  onUpdateSettings: (newSettings: Partial<Settings>) => void;
  notes: Note[];
  onImportNotes: (imported: Partial<Note>[]) => void;
}

const PROVIDER_PRESETS: Record<
  string,
  {
    name: string;
    baseUrl: string;
    description: string;
    defaultChat: string;
    defaultFast: string;
    defaultCode: string;
    defaultEmbedding: string;
    chatOptions: string[];
    fastOptions: string[];
    codeOptions: string[];
    embeddingOptions: string[];
  }
> = {
  nvidia: {
    name: 'NVIDIA NIM (Free Endpoints)',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    description: 'High performance free endpoints powered by NVIDIA GPU infrastructure',
    defaultChat: 'meta/llama-3.3-70b-instruct',
    defaultFast: 'meta/llama-3.1-8b-instruct',
    defaultCode: 'qwen/qwen2.5-coder-32b-instruct',
    defaultEmbedding: 'nvidia/nv-embedqa-e5-v5',
    chatOptions: [
      'meta/llama-3.3-70b-instruct',
      'nvidia/llama-3.1-nemotron-70b-instruct',
      'mistralai/mistral-large-2411',
      'deepseek-ai/deepseek-r1',
      'meta/llama-3.1-70b-instruct',
      'meta/llama3-70b-instruct',
    ],
    fastOptions: [
      'meta/llama-3.1-8b-instruct',
      'mistralai/mistral-7b-instruct-v0.3',
      'microsoft/phi-3-mini-4k-instruct',
      'google/gemma-2-9b-it',
    ],
    codeOptions: [
      'qwen/qwen2.5-coder-32b-instruct',
      'deepseek-ai/deepseek-r1',
      'meta/codellama-70b-instruct',
      'mistralai/codestral-22b-v0.1',
    ],
    embeddingOptions: [
      'nvidia/nv-embedqa-e5-v5',
      'baai/bge-m3',
      'snowflake/arctic-embed-l',
    ],
  },
  openrouter: {
    name: 'OpenRouter (Free / Open)',
    baseUrl: 'https://openrouter.ai/api/v1',
    description: 'Unified gateway with hundreds of open models and free endpoints',
    defaultChat: 'meta-llama/llama-3.3-70b-instruct:free',
    defaultFast: 'meta-llama/llama-3.1-8b-instruct:free',
    defaultCode: 'qwen/qwen-2.5-coder-32b-instruct:free',
    defaultEmbedding: 'openai/text-embedding-3-small',
    chatOptions: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'deepseek/deepseek-r1:free',
      'google/gemini-2.0-flash-exp:free',
      'mistralai/mistral-7b-instruct:free',
      'anthropic/claude-3.5-sonnet',
      'openai/gpt-4o',
    ],
    fastOptions: [
      'meta-llama/llama-3.1-8b-instruct:free',
      'mistralai/mistral-7b-instruct:free',
      'google/gemini-2.0-flash-lite-preview-02-05:free',
    ],
    codeOptions: [
      'qwen/qwen-2.5-coder-32b-instruct:free',
      'deepseek/deepseek-r1:free',
    ],
    embeddingOptions: [
      'openai/text-embedding-3-small',
      'baai/bge-large-en-v1.5',
    ],
  },
  groq: {
    name: 'Groq (Ultra-Fast)',
    baseUrl: 'https://api.groq.com/openai/v1',
    description: 'Ultra-low latency inference on Groq LPUs',
    defaultChat: 'llama-3.3-70b-versatile',
    defaultFast: 'llama-3.1-8b-instant',
    defaultCode: 'deepseek-r1-distill-llama-70b',
    defaultEmbedding: 'nomic-embed-text',
    chatOptions: [
      'llama-3.3-70b-versatile',
      'deepseek-r1-distill-llama-70b',
      'llama-3.1-70b-versatile',
      'mixtral-8x7b-32768',
    ],
    fastOptions: ['llama-3.1-8b-instant', 'gemma2-9b-it'],
    codeOptions: ['deepseek-r1-distill-llama-70b', 'llama-3.3-70b-versatile'],
    embeddingOptions: ['nomic-embed-text'],
  },
  ollama: {
    name: 'Ollama (Localhost)',
    baseUrl: 'http://localhost:11434/v1',
    description: 'Run completely offline and locally on your own machine',
    defaultChat: 'llama3.2',
    defaultFast: 'llama3.2',
    defaultCode: 'qwen2.5-coder',
    defaultEmbedding: 'nomic-embed-text',
    chatOptions: ['llama3.2', 'llama3.3', 'mistral', 'deepseek-r1'],
    fastOptions: ['llama3.2', 'phi3', 'gemma2:2b'],
    codeOptions: ['qwen2.5-coder', 'deepseek-r1', 'codellama'],
    embeddingOptions: ['nomic-embed-text', 'mxbai-embed-large'],
  },
  openai: {
    name: 'OpenAI API',
    baseUrl: 'https://api.openai.com/v1',
    description: 'Official OpenAI API models',
    defaultChat: 'gpt-4o-mini',
    defaultFast: 'gpt-4o-mini',
    defaultCode: 'gpt-4o',
    defaultEmbedding: 'text-embedding-3-small',
    chatOptions: ['gpt-4o-mini', 'gpt-4o', 'o3-mini'],
    fastOptions: ['gpt-4o-mini'],
    codeOptions: ['gpt-4o', 'gpt-4o-mini', 'o3-mini'],
    embeddingOptions: ['text-embedding-3-small', 'text-embedding-3-large'],
  },
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  notes,
  onImportNotes,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'ai' | 'backup'>('ai');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success?: boolean;
    message?: string;
  } | null>(null);

  // Dynamic models fetched from provider
  const [fetchedModels, setFetchedModels] = useState<{
    chat: string[];
    fast: string[];
    code: string[];
    embedding: string[];
  } | null>(null);

  const aiSettings = settings.ai || {
    providerName: 'nvidia',
    baseUrl: 'https://integrate.api.nvidia.com/v1',
    apiKey: '',
    chatModel: 'meta/llama-3.3-70b-instruct',
    fastModel: 'meta/llama-3.1-8b-instruct',
    codeModel: 'qwen/qwen2.5-coder-32b-instruct',
    embeddingModel: 'nvidia/nv-embedqa-e5-v5',
  };

  const currentPreset = PROVIDER_PRESETS[aiSettings.providerName] || PROVIDER_PRESETS.nvidia;

  const handleUpdateAISettings = (partial: Partial<AISettings>) => {
    onUpdateSettings({
      ai: {
        ...aiSettings,
        ...partial,
      },
    });
    setTestResult(null);
  };

  const handleSelectPreset = (presetKey: string) => {
    const preset = PROVIDER_PRESETS[presetKey];
    if (preset) {
      handleUpdateAISettings({
        providerName: presetKey as any,
        baseUrl: preset.baseUrl,
        chatModel: preset.defaultChat,
        fastModel: preset.defaultFast,
        codeModel: preset.defaultCode,
        embeddingModel: preset.defaultEmbedding,
      });
      setFetchedModels(null);
    }
  };

  const handleTestAndFetchModels = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      // 1. Fetch dynamic models from /v1/models
      const modelsRes = await aiClient.fetchModels({
        baseUrl: aiSettings.baseUrl,
        apiKey: aiSettings.apiKey,
      });

      if (modelsRes?.models) {
        setFetchedModels({
          chat: modelsRes.models.chat || [],
          fast: modelsRes.models.fast || [],
          code: modelsRes.models.code || [],
          embedding: modelsRes.models.embedding || [],
        });
      }

      // 2. Perform end-to-end connection test
      const testRes = await aiClient.testConnection({
        baseUrl: aiSettings.baseUrl,
        apiKey: aiSettings.apiKey,
        chatModel: aiSettings.chatModel,
      });

      setTestResult({
        success: true,
        message: `Connected successfully! (Model: ${testRes.modelUsed})`,
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection failed. Please check Base URL and API Key.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const imported = await importMarkdownFiles(e.target.files);
      if (imported.length > 0) {
        onImportNotes(imported);
      }
      e.target.value = '';
    }
  };

  if (!isOpen) return null;

  // Options for model selectors: combine fetched models + preset fallbacks + current selection
  const chatOptions = Array.from(
    new Set([
      aiSettings.chatModel,
      ...(fetchedModels?.chat || []),
      ...currentPreset.chatOptions,
    ])
  ).filter(Boolean);

  const fastOptions = Array.from(
    new Set([
      aiSettings.fastModel,
      ...(fetchedModels?.fast || []),
      ...currentPreset.fastOptions,
    ])
  ).filter(Boolean);

  const codeOptions = Array.from(
    new Set([
      aiSettings.codeModel,
      ...(fetchedModels?.code || []),
      ...currentPreset.codeOptions,
    ])
  ).filter(Boolean);

  const embeddingOptions = Array.from(
    new Set([
      aiSettings.embeddingModel,
      ...(fetchedModels?.embedding || []),
      ...currentPreset.embeddingOptions,
    ])
  ).filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-zinc-950/40 dark:bg-zinc-950/70 backdrop-blur-xs animate-in fade-in duration-100"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#1c1917] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-2xl shadow-2xl overflow-hidden text-[#1c1917] dark:text-[#fafaf9] max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#e7e5e4] dark:border-[#262626] shrink-0">
          <div className="flex items-center space-x-2">
            <h2 className="text-base font-semibold">Settings</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9] hover:bg-[#f5f5f4] dark:hover:bg-[#262626] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-[#e7e5e4] dark:border-[#262626] px-4 bg-[#fafaf9] dark:bg-[#141210] shrink-0 gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center space-x-1.5 py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'ai'
                ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI & Models (NVIDIA NIM / OpenAI)</span>
          </button>

          <button
            onClick={() => setActiveTab('editor')}
            className={`flex items-center space-x-1.5 py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'editor'
                ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9]'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Editor & Appearance</span>
          </button>

          <button
            onClick={() => setActiveTab('backup')}
            className={`flex items-center space-x-1.5 py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'backup'
                ? 'border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-[#78716c] dark:text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9]'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Backup & Export</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 text-xs overflow-y-auto flex-1 space-y-5">
          {activeTab === 'ai' && (
            <div className="space-y-4">
              {/* Provider Selector */}
              <div>
                <label className="block text-[11px] font-semibold text-[#a8a29e] dark:text-[#78716c] uppercase tracking-wider mb-2">
                  AI Provider Preset
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.entries(PROVIDER_PRESETS).map(([key, preset]) => {
                    const isSelected = aiSettings.providerName === key;
                    return (
                      <button
                        key={key}
                        onClick={() => handleSelectPreset(key)}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 text-indigo-950 dark:text-indigo-100 font-semibold shadow-2xs'
                            : 'border-[#e7e5e4] dark:border-[#3f3f46] hover:bg-[#fafaf9] dark:hover:bg-[#262626]/50 text-[#78716c] dark:text-[#a8a29e]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium truncate">{preset.name.split(' ')[0]}</span>
                          {isSelected && <CheckCircle2 className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                        </div>
                        <p className="text-[10px] opacity-75 truncate">{preset.name.split('(')[1]?.replace(')', '') || 'Standard'}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Endpoint & Key Configuration */}
              <div className="bg-[#f5f5f4]/60 dark:bg-[#262626]/40 p-3.5 rounded-xl border border-[#e7e5e4] dark:border-[#3f3f46] space-y-3">
                {/* Base URL */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-[#78716c] dark:text-[#a8a29e] flex items-center space-x-1">
                      <Globe className="w-3 h-3" />
                      <span>API Base URL</span>
                    </label>
                    <span className="text-[10px] text-[#a8a29e]">OpenAI Compatible /v1</span>
                  </div>
                  <input
                    type="text"
                    value={aiSettings.baseUrl}
                    onChange={(e) => handleUpdateAISettings({ baseUrl: e.target.value })}
                    placeholder="https://integrate.api.nvidia.com/v1"
                    className="w-full bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg px-2.5 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>

                {/* API Key */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-[#78716c] dark:text-[#a8a29e] flex items-center space-x-1">
                      <Key className="w-3 h-3" />
                      <span>API Key</span>
                    </label>
                    <span className="text-[10px] text-[#a8a29e]">Saved locally in browser</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={aiSettings.apiKey || ''}
                      onChange={(e) => handleUpdateAISettings({ apiKey: e.target.value })}
                      placeholder="nvapi-... (Optional: falls back to server .env if empty)"
                      className="w-full bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#a8a29e] hover:text-[#1c1917] dark:hover:text-[#fafaf9]"
                    >
                      {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-[#78716c] dark:text-[#a8a29e] mt-1">
                    Tip: If left blank, the app uses your server's <code className="px-1 py-0.5 bg-[#e7e5e4] dark:bg-[#333] rounded font-mono text-[9px]">AI_API_KEY</code> / <code className="px-1 py-0.5 bg-[#e7e5e4] dark:bg-[#333] rounded font-mono text-[9px]">.env</code> automatically.
                  </p>
                </div>

                {/* Test & Fetch Button */}
                <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <button
                    onClick={handleTestAndFetchModels}
                    disabled={isTesting}
                    className="flex items-center justify-center space-x-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-xs transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                    <span>{isTesting ? 'Testing & Fetching Models...' : 'Test Connection & Fetch Models'}</span>
                  </button>

                  {testResult && (
                    <div
                      className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[11px] ${
                        testResult.success
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                      }`}
                    >
                      {testResult.success ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{testResult.message}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Model Selectors per Feature */}
              <div>
                <label className="block text-[11px] font-semibold text-[#a8a29e] dark:text-[#78716c] uppercase tracking-wider mb-2">
                  Assigned Feature Models
                </label>
                <div className="space-y-2.5 bg-[#f5f5f4]/60 dark:bg-[#262626]/40 p-3.5 rounded-xl border border-[#e7e5e4] dark:border-[#3f3f46]">
                  {/* 1. Chat & Copilot Model */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium flex items-center space-x-1.5">
                        <Bot className="w-3.5 h-3.5 text-indigo-500" />
                        <span>Chat & Copilot / RAG Model</span>
                      </span>
                    </div>
                    <select
                      value={aiSettings.chatModel}
                      onChange={(e) => handleUpdateAISettings({ chatModel: e.target.value })}
                      className="w-full bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg px-2.5 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none font-mono"
                    >
                      {chatOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Fast / Metadata Model */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>Fast / Auto-Tagging & Titles Model</span>
                      </span>
                    </div>
                    <select
                      value={aiSettings.fastModel}
                      onChange={(e) => handleUpdateAISettings({ fastModel: e.target.value })}
                      className="w-full bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg px-2.5 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none font-mono"
                    >
                      {fastOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Code Assistant Model */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium flex items-center space-x-1.5">
                        <Code2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>Code Assistant & Debugging Model</span>
                      </span>
                    </div>
                    <select
                      value={aiSettings.codeModel}
                      onChange={(e) => handleUpdateAISettings({ codeModel: e.target.value })}
                      className="w-full bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg px-2.5 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none font-mono"
                    >
                      {codeOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 4. Embedding Model */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium flex items-center space-x-1.5">
                        <Layers className="w-3.5 h-3.5 text-violet-500" />
                        <span>Text Embedding Model (Semantic Search)</span>
                      </span>
                    </div>
                    <select
                      value={aiSettings.embeddingModel}
                      onChange={(e) => handleUpdateAISettings({ embeddingModel: e.target.value })}
                      className="w-full bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg px-2.5 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none font-mono"
                    >
                      {embeddingOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'editor' && (
            <div className="space-y-4">
              {/* Theme Section */}
              <div>
                <label className="block text-[11px] font-semibold text-[#a8a29e] dark:text-[#78716c] uppercase tracking-wider mb-2">
                  Theme Appearance
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['light', 'dark', 'system'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => onUpdateSettings({ theme: t })}
                      className={`flex items-center justify-center space-x-1.5 min-h-[40px] p-2 rounded-xl border transition-all capitalize ${
                        settings.theme === t
                          ? 'border-[#1c1917] dark:border-[#fafaf9] bg-[#f5f5f4] dark:bg-[#262626] font-semibold text-[#1c1917] dark:text-[#fafaf9] shadow-2xs'
                          : 'border-[#e7e5e4] dark:border-[#3f3f46] hover:bg-[#fafaf9] dark:hover:bg-[#262626]/50 text-[#78716c] dark:text-[#a8a29e]'
                      }`}
                    >
                      {t === 'light' && <Sun className="w-3.5 h-3.5" />}
                      {t === 'dark' && <Moon className="w-3.5 h-3.5" />}
                      {t === 'system' && <Monitor className="w-3.5 h-3.5" />}
                      <span>{t}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Typography & Editor */}
              <div>
                <label className="block text-[11px] font-semibold text-[#a8a29e] dark:text-[#78716c] uppercase tracking-wider mb-2">
                  Typography & Behavior
                </label>
                <div className="space-y-3 bg-[#f5f5f4]/60 dark:bg-[#262626]/40 p-3 rounded-xl border border-[#e7e5e4] dark:border-[#3f3f46]">
                  {/* Font Family */}
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Font Family</span>
                    <select
                      value={settings.fontFamily}
                      onChange={(e) => onUpdateSettings({ fontFamily: e.target.value as FontFamily })}
                      className="bg-white dark:bg-[#1c1917] border border-[#d6d3d1] dark:border-[#3f3f46] rounded-lg px-2.5 py-1.5 text-xs text-[#1c1917] dark:text-[#fafaf9] focus:outline-none"
                    >
                      <option value="sans">Sans-serif (Plus Jakarta)</option>
                      <option value="mono">Monospace (JetBrains Mono)</option>
                      <option value="serif">Serif (Newsreader)</option>
                    </select>
                  </div>

                  {/* Font Size */}
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Font Size ({settings.fontSize}px)</span>
                    <input
                      type="range"
                      min="13"
                      max="22"
                      value={settings.fontSize}
                      onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                      className="w-32 accent-[#1c1917] dark:accent-[#fafaf9] cursor-pointer"
                    />
                  </div>

                  {/* Line Numbers */}
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Show Line Numbers</span>
                    <input
                      type="checkbox"
                      checked={settings.showLineNumbers}
                      onChange={(e) => onUpdateSettings({ showLineNumbers: e.target.checked })}
                      className="w-4 h-4 rounded border-[#d6d3d1] dark:border-[#52525b] accent-[#1c1917] dark:accent-[#fafaf9] cursor-pointer"
                    />
                  </div>

                  {/* Word Wrap */}
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Word Wrap</span>
                    <input
                      type="checkbox"
                      checked={settings.wordWrap}
                      onChange={(e) => onUpdateSettings({ wordWrap: e.target.checked })}
                      className="w-4 h-4 rounded border-[#d6d3d1] dark:border-[#52525b] accent-[#1c1917] dark:accent-[#fafaf9] cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#a8a29e] dark:text-[#78716c] uppercase tracking-wider mb-2">
                  Import & Export Data
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => exportAllNotesAsZIP(notes)}
                    className="flex-1 min-h-[40px] flex items-center justify-center space-x-2 p-2 bg-[#f5f5f4] dark:bg-[#262626] hover:bg-[#e7e5e4] dark:hover:bg-[#333] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-xl transition-colors font-medium text-[#1c1917] dark:text-[#fafaf9]"
                  >
                    <Archive className="w-4 h-4 text-[#78716c] dark:text-[#a8a29e]" />
                    <span>Export ZIP Backup</span>
                  </button>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileImport}
                    multiple
                    accept=".md,.markdown,.txt"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 min-h-[40px] flex items-center justify-center space-x-2 p-2 bg-[#f5f5f4] dark:bg-[#262626] hover:bg-[#e7e5e4] dark:hover:bg-[#333] border border-[#e7e5e4] dark:border-[#3f3f46] rounded-xl transition-colors font-medium text-[#1c1917] dark:text-[#fafaf9]"
                  >
                    <Upload className="w-4 h-4 text-[#78716c] dark:text-[#a8a29e]" />
                    <span>Import Markdown</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-[#f5f5f4] dark:bg-[#262626]/50 border-t border-[#e7e5e4] dark:border-[#262626] flex items-center justify-between shrink-0">
          <span className="text-[11px] text-[#78716c] dark:text-[#a8a29e] truncate">
            {aiSettings.providerName === 'nvidia' ? 'NVIDIA NIM' : aiSettings.providerName.toUpperCase()} • {aiSettings.chatModel.split('/').pop()}
          </span>
          <button
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 bg-[#1c1917] hover:bg-[#333] dark:bg-[#fafaf9] dark:hover:bg-[#e7e5e4] text-white dark:text-[#1c1917] rounded-xl font-semibold text-xs transition-colors shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
