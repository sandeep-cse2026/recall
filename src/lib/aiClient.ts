/**
 * AI Service Client for interacting with OpenAI-compatible server-side API endpoints
 * Supports NVIDIA NIM, OpenRouter, Groq, Ollama, OpenAI, and custom providers
 */

import { AISettings } from '../types/note';
import { DEFAULT_AI_SETTINGS } from './storage';

export interface AITransformOptions {
  action:
    | 'rewrite'
    | 'fix_grammar'
    | 'make_concise'
    | 'make_professional'
    | 'simplify'
    | 'expand'
    | 'continue_writing'
    | 'translate'
    | 'custom';
  text?: string;
  context?: string;
  instruction?: string;
  customPrompt?: string;
}

export interface AISummarizeOptions {
  noteContent: string;
  mode?: 'standard' | 'bullets' | 'actions';
}

export interface AIMetadataResult {
  suggestedTitle: string;
  suggestedTags: string[];
  category: string;
  oneLineSummary: string;
}

export interface AIStudyData {
  flashcards: Array<{ front: string; back: string; tag?: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  keyConcepts: string[];
}

export interface AISemanticSearchResult {
  rankedIds: Array<{
    id: string;
    score: number;
    matchedConcept: string;
  }>;
}

export interface AIModelsResponse {
  status: string;
  baseUrl: string;
  models: {
    chat: string[];
    fast: string[];
    code: string[];
    embedding: string[];
    all: string[];
  };
  presets: Record<string, any>;
}

/**
 * Parse an SSE streaming response into accumulated text plus final metadata frame.
 * Falls back to a plain JSON response if the server returns one (non-streaming).
 */
async function readSSEStream(res: Response, onDelta?: (delta: string) => void) {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}: Request failed` }));
    throw new Error(err.error || `HTTP ${res.status}: Request failed`);
  }

  // Non-streaming fallback (e.g. stream flag not supported by a proxy)
  if (!res.body) {
    const data = await res.json().catch(() => ({}));
    return {
      text:
        data.result ?? data.answer ?? data.summary ?? data.mermaid ?? data.error ?? '',
      meta: data as Record<string, unknown>,
    };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';
  let meta: Record<string, unknown> = {};
  let streamEnded = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done || streamEnded) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const raw = trimmed.slice(5).trim();
        if (raw === '[DONE]') {
          streamEnded = true;
          break;
        }
        try {
          const frame = JSON.parse(raw);
          if (typeof frame.delta === 'string' && frame.delta.length > 0) {
            full += frame.delta;
            onDelta?.(frame.delta);
          }
          if (frame.done) {
            meta = { ...meta, ...frame };
          }
        } catch {
          // ignore malformed frames
        }
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // ignore
    }
  }

  return { text: full, meta };
}

/**
 * Retrieve current AI settings from localStorage cache
 */
function getActiveAISettings(): AISettings {
  try {
    const raw = localStorage.getItem('notes_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.ai) {
        return { ...DEFAULT_AI_SETTINGS, ...parsed.ai };
      }
    }
  } catch {
    // fallback
  }
  return DEFAULT_AI_SETTINGS;
}

/**
 * Build request headers including custom AI settings if present
 */
function getAIHeaders(customConfig?: Partial<AISettings>): Record<string, string> {
  const active = { ...getActiveAISettings(), ...(customConfig || {}) };
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (active.baseUrl) {
    headers['x-ai-base-url'] = active.baseUrl;
  }
  if (active.apiKey && active.apiKey.trim().length > 0) {
    headers['x-ai-api-key'] = active.apiKey.trim();
  }
  if (active.chatModel) {
    headers['x-ai-model-chat'] = active.chatModel;
  }
  if (active.fastModel) {
    headers['x-ai-model-fast'] = active.fastModel;
  }
  if (active.codeModel) {
    headers['x-ai-model-code'] = active.codeModel;
  }
  if (active.embeddingModel) {
    headers['x-ai-model-embedding'] = active.embeddingModel;
  }

  return headers;
}

export const aiClient = {
  /**
   * Fetch available models dynamically from provider endpoint
   */
  async fetchModels(customConfig?: Partial<AISettings>, signal?: AbortSignal): Promise<AIModelsResponse> {
    const res = await fetch('/api/ai/models', {
      method: 'POST',
      headers: getAIHeaders(customConfig),
      signal,
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch models from provider (${res.status})`);
    }
    return (await res.json()) as AIModelsResponse;
  },

  /**
   * Test connection to provider with currently entered base URL and API key
   */
  async testConnection(customConfig?: Partial<AISettings>, signal?: AbortSignal): Promise<{ success: boolean; message: string; modelUsed: string }> {
    const res = await fetch('/api/ai/transform', {
      method: 'POST',
      headers: getAIHeaders(customConfig),
      body: JSON.stringify({
        action: 'rewrite',
        text: 'Connection verified',
      }),
      signal,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Connection failed' }));
      throw new Error(err.error || `HTTP ${res.status}: Connection failed`);
    }

    const data = await res.json();
    return {
      success: true,
      message: 'Successfully connected to AI provider!',
      modelUsed: data.modelUsed || 'default',
    };
  },

  /**
   * Transform text (Rewrite, Grammar, Tone, Simplify, Expand, etc.)
   */
  async transform(options: AITransformOptions, signal?: AbortSignal) {
    const res = await fetch('/api/ai/transform', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify(options),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to transform text');
    }
    return (await res.json()) as { result: string; original?: string; action: string; modelUsed?: string };
  },

  /**
   * Summarize Note or Extract Action Items
   */
  async summarize(options: AISummarizeOptions, signal?: AbortSignal) {
    const res = await fetch('/api/ai/summarize', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify(options),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to summarize');
    }
    return (await res.json()) as { summary: string; modelUsed?: string };
  },

  /**
   * Smart Metadata (Title, Tags, Category, TLDR)
   */
  async generateMetadata(content: string, currentTitle?: string, signal?: AbortSignal) {
    const res = await fetch('/api/ai/metadata', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ content, currentTitle }),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to generate metadata');
    }
    return (await res.json()) as AIMetadataResult;
  },

  /**
   * Ask single note or ask all notes (RAG Knowledge Base)
   */
  async ask(
    query: string,
    activeNote?: { id: string; title: string; content: string } | null,
    allNotes?: Array<{ id: string; title: string; content: string }>,
    isKnowledgeBase: boolean = false,
    signal?: AbortSignal
  ) {
    const res = await fetch('/api/ai/ask', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ query, activeNote, allNotes, isKnowledgeBase }),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to query AI');
    }
    return (await res.json()) as {
      answer: string;
      citations?: Array<{ id: string; title: string }>;
      modelUsed?: string;
    };
  },

  /**
   * Code Assistant (Explain, Debug, Refactor, Document, Tests, Convert)
   */
  async codeAssist(
    code: string,
    language: string,
    action: 'explain' | 'debug' | 'refactor' | 'document' | 'tests' | 'convert',
    targetLanguage?: string,
    signal?: AbortSignal
  ) {
    const res = await fetch('/api/ai/code', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ code, language, action, targetLanguage }),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to process code');
    }
    return (await res.json()) as { result: string; modelUsed?: string };
  },

  /**
   * Mermaid Diagram Generator
   */
  async generateDiagram(
    prompt?: string,
    noteContent?: string,
    diagramType: string = 'flowchart',
    signal?: AbortSignal
  ) {
    const res = await fetch('/api/ai/diagram', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ prompt, noteContent, diagramType }),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to generate diagram');
    }
    return (await res.json()) as { mermaid: string; modelUsed?: string };
  },

  /**
   * Study Mode Generator (Flashcards + Quiz)
   */
  async generateStudyMaterials(noteContent: string, signal?: AbortSignal) {
    const res = await fetch('/api/ai/study', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ noteContent }),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to generate study materials');
    }
    return (await res.json()) as AIStudyData;
  },

  /**
   * Semantic Search Ranking
   */
  async semanticSearch(
    query: string,
    notes: Array<{ id: string; title: string; content: string; tags?: string[] }>,
    signal?: AbortSignal
  ) {
    const res = await fetch('/api/ai/semantic-search', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ query, notes }),
      signal,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'AI Request failed' }));
      throw new Error(err.error || 'Failed to perform semantic search');
    }
    return (await res.json()) as AISemanticSearchResult;
  },

  /**
   * Stream a text transformation (Rewrite, Grammar, Tone, etc.)
   * Invokes onDelta with each incoming chunk and resolves with the full result.
   */
  async streamTransform(
    options: AITransformOptions,
    onDelta?: (delta: string) => void,
    signal?: AbortSignal
  ): Promise<{ result: string; modelUsed?: string; action?: string }> {
    const res = await fetch('/api/ai/transform', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ ...options, stream: true }),
      signal,
    });
    const { text, meta } = await readSSEStream(res, onDelta);
    return {
      result: text,
      modelUsed: (meta.modelUsed as string) || undefined,
      action: (meta.action as string) || options.action,
    };
  },

  /**
   * Stream note summarization / action item extraction
   */
  async streamSummarize(
    options: AISummarizeOptions,
    onDelta?: (delta: string) => void,
    signal?: AbortSignal
  ): Promise<{ summary: string; modelUsed?: string }> {
    const res = await fetch('/api/ai/summarize', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ ...options, stream: true }),
      signal,
    });
    const { text, meta } = await readSSEStream(res, onDelta);
    return {
      summary: text,
      modelUsed: (meta.modelUsed as string) || undefined,
    };
  },

  /**
   * Stream a question about a single note or the whole knowledge base (RAG)
   */
  async streamAsk(
    query: string,
    activeNote?: { id: string; title: string; content: string } | null,
    allNotes?: Array<{ id: string; title: string; content: string }>,
    isKnowledgeBase: boolean = false,
    onDelta?: (delta: string) => void,
    signal?: AbortSignal
  ): Promise<{
    answer: string;
    citations?: Array<{ id: string; title: string }>;
    modelUsed?: string;
  }> {
    const res = await fetch('/api/ai/ask', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ query, activeNote, allNotes, isKnowledgeBase, stream: true }),
      signal,
    });
    const { text, meta } = await readSSEStream(res, onDelta);
    return {
      answer: text,
      citations: (meta.citations as Array<{ id: string; title: string }>) || undefined,
      modelUsed: (meta.modelUsed as string) || undefined,
    };
  },

  /**
   * Stream code assistant output (Explain, Debug, Refactor, etc.)
   */
  async streamCodeAssist(
    code: string,
    language: string,
    action: 'explain' | 'debug' | 'refactor' | 'document' | 'tests' | 'convert',
    targetLanguage?: string,
    onDelta?: (delta: string) => void,
    signal?: AbortSignal
  ): Promise<{ result: string; modelUsed?: string }> {
    const res = await fetch('/api/ai/code', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ code, language, action, targetLanguage, stream: true }),
      signal,
    });
    const { text, meta } = await readSSEStream(res, onDelta);
    return {
      result: text,
      modelUsed: (meta.modelUsed as string) || undefined,
    };
  },

  /**
   * Stream a Mermaid diagram. The finalized cleaned syntax is delivered in the
   * closing metadata frame; text accumulates live for a raw preview meanwhile.
   */
  async streamGenerateDiagram(
    prompt?: string,
    noteContent?: string,
    diagramType: string = 'flowchart',
    onDelta?: (delta: string) => void,
    signal?: AbortSignal
  ): Promise<{ mermaid: string; modelUsed?: string }> {
    const res = await fetch('/api/ai/diagram', {
      method: 'POST',
      headers: getAIHeaders(),
      body: JSON.stringify({ prompt, noteContent, diagramType, stream: true }),
      signal,
    });
    const { text, meta } = await readSSEStream(res, onDelta);
    return {
      mermaid: (meta.mermaid as string) || text,
      modelUsed: (meta.modelUsed as string) || undefined,
    };
  },
};
