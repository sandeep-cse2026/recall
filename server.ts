import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Curated Fallback Presets for popular OpenAI-compatible providers
const PROVIDER_PRESETS: Record<
  string,
  {
    name: string;
    baseUrl: string;
    chatModels: string[];
    fastModels: string[];
    codeModels: string[];
    embeddingModels: string[];
  }
> = {
  nvidia: {
    name: "NVIDIA NIM (Free Endpoints Available)",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    chatModels: [
      "meta/llama-3.3-70b-instruct",
      "nvidia/llama-3.1-nemotron-70b-instruct",
      "mistralai/mistral-large-2411",
      "deepseek-ai/deepseek-r1",
      "meta/llama-3.1-70b-instruct",
      "meta/llama3-70b-instruct",
    ],
    fastModels: [
      "meta/llama-3.1-8b-instruct",
      "mistralai/mistral-7b-instruct-v0.3",
      "microsoft/phi-3-mini-4k-instruct",
      "google/gemma-2-9b-it",
    ],
    codeModels: [
      "qwen/qwen2.5-coder-32b-instruct",
      "deepseek-ai/deepseek-r1",
      "meta/codellama-70b-instruct",
      "mistralai/codestral-22b-v0.1",
    ],
    embeddingModels: [
      "nvidia/nv-embedqa-e5-v5",
      "baai/bge-m3",
      "snowflake/arctic-embed-l",
    ],
  },
  openrouter: {
    name: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    chatModels: [
      "meta-llama/llama-3.3-70b-instruct:free",
      "deepseek/deepseek-r1:free",
      "google/gemini-2.0-flash-exp:free",
      "mistralai/mistral-7b-instruct:free",
      "anthropic/claude-3.5-sonnet",
      "openai/gpt-4o",
    ],
    fastModels: [
      "meta-llama/llama-3.1-8b-instruct:free",
      "mistralai/mistral-7b-instruct:free",
      "google/gemini-2.0-flash-lite-preview-02-05:free",
    ],
    codeModels: [
      "qwen/qwen-2.5-coder-32b-instruct:free",
      "deepseek/deepseek-r1:free",
    ],
    embeddingModels: [
      "openai/text-embedding-3-small",
      "baai/bge-large-en-v1.5",
    ],
  },
  groq: {
    name: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    chatModels: [
      "llama-3.3-70b-versatile",
      "deepseek-r1-distill-llama-70b",
      "llama-3.1-70b-versatile",
      "mixtral-8x7b-32768",
    ],
    fastModels: ["llama-3.1-8b-instant", "gemma2-9b-it"],
    codeModels: [
      "deepseek-r1-distill-llama-70b",
      "llama-3.3-70b-versatile",
    ],
    embeddingModels: ["nomic-embed-text"],
  },
  ollama: {
    name: "Ollama (Localhost)",
    baseUrl: "http://localhost:11434/v1",
    chatModels: ["llama3.2", "llama3.3", "mistral", "deepseek-r1"],
    fastModels: ["llama3.2", "phi3", "gemma2:2b"],
    codeModels: ["qwen2.5-coder", "deepseek-r1", "codellama"],
    embeddingModels: ["nomic-embed-text", "mxbai-embed-large"],
  },
  openai: {
    name: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    chatModels: ["gpt-4o-mini", "gpt-4o", "o3-mini"],
    fastModels: ["gpt-4o-mini"],
    codeModels: ["gpt-4o", "gpt-4o-mini", "o3-mini"],
    embeddingModels: ["text-embedding-3-small", "text-embedding-3-large"],
  },
};

/**
 * Resolve AI Configuration (Base URL, API Key, Model Selection)
 * Prioritizes request headers/body (from client Settings UI) with fallback to server environment variables
 */
function resolveAIConfig(req: express.Request, task: "chat" | "fast" | "code" | "embedding" = "chat") {
  // Client-specified headers (from Settings modal)
  // const clientBaseUrl = (req.headers["x-ai-base-url"] as string) || req.body?.aiConfig?.baseUrl;
  // const clientApiKey = (req.headers["x-ai-api-key"] as string) || req.body?.aiConfig?.apiKey;
  // const clientChatModel = (req.headers["x-ai-model-chat"] as string) || req.body?.aiConfig?.chatModel;
  // const clientFastModel = (req.headers["x-ai-model-fast"] as string) || req.body?.aiConfig?.fastModel;
  // const clientCodeModel = (req.headers["x-ai-model-code"] as string) || req.body?.aiConfig?.codeModel;
  // const clientEmbeddingModel = (req.headers["x-ai-model-embedding"] as string) || req.body?.aiConfig?.embeddingModel;

  // Base URL resolution
  let baseUrl =
    // clientBaseUrl ||
    process.env.AI_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    process.env.NVIDIA_BASE_URL ||
    "https://integrate.api.nvidia.com/v1";

  // Clean trailing slashes
  baseUrl = baseUrl.trim().replace(/\/+$/, "");

  // API Key resolution: client key > AI_API_KEY > NVIDIA_API_KEY > OPENAI_API_KEY > GEMINI_API_KEY
  const apiKey =
    // clientApiKey ||
    process.env.AI_API_KEY ||
    process.env.NVIDIA_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GEMINI_API_KEY ||
    "";

  // Determine model based on task
  let model = "";
  if (task === "fast") {
    model =
      // clientFastModel ||
      process.env.AI_MODEL_FAST ||
      "meta/llama-3.1-8b-instruct";
  } else if (task === "code") {
    model =
      // clientCodeModel ||
      process.env.AI_MODEL_CODE ||
      "qwen/qwen2.5-coder-32b-instruct";
  } else if (task === "embedding") {
    model =
      // clientEmbeddingModel ||
      process.env.AI_MODEL_EMBEDDING ||
      "nvidia/nv-embedqa-e5-v5";
  } else {
    model =
      // clientChatModel ||
      process.env.AI_MODEL_CHAT ||
      "meta/llama-3.3-70b-instruct";
  }

  return { baseUrl, apiKey, model };
}

/**
 * Universal OpenAI-Compatible Chat Completion Caller
 * Supports both buffered (JSON) and streaming (SSE) responses.
 */
async function callOpenAIChat({
  baseUrl,
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxTokens = 4096,
  jsonMode = false,
  stream = false,
  onChunk,
}: {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  stream?: boolean;
  onChunk?: (delta: string) => void;
}): Promise<string> {
  const url = `${baseUrl}/chat/completions`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const payload: any = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream,
  };

  if (jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  let response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  // If json_object mode is rejected by the model/provider, retry without response_format
  if (!response.ok && jsonMode && !stream) {
    const errText = await response.text();
    if (errText.includes("response_format") || errText.includes("json_object") || response.status === 400) {
      delete payload.response_format;
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
    } else {
      throw new Error(`AI Provider Error (${response.status}): ${errText}`);
    }
  }

  if (!response.ok) {
    const errorData = await response.text();
    let errorMessage = errorData;
    try {
      const parsed = JSON.parse(errorData);
      errorMessage = parsed?.error?.message || parsed?.message || errorData;
    } catch {
      // ignore
    }
    throw new Error(`AI Provider (${baseUrl}) responded with ${response.status}: ${errorMessage}`);
  }

  // Streaming path: consume the SSE stream and accumulate deltas
  if (stream && response.body) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let full = "";
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const chunk = JSON.parse(data);
          const delta = chunk?.choices?.[0]?.delta?.content ?? "";
          if (delta) {
            full += delta;
            onChunk?.(delta);
          }
        } catch {
          // ignore malformed keep-alive frames
        }
      }
    }

    if (!full) {
      throw new Error("Stream ended without receiving any content from AI provider.");
    }
    return full;
  }

  const data = (await response.json()) as any;
  const content = data?.choices?.[0]?.message?.content;
  if (content === undefined || content === null) {
    throw new Error("No response content received from AI provider.");
  }
  return content;
}

/**
 * Mark an Express response as Server-Sent Events and flush headers
 */
function startSSE(res: express.Response) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }
}

/**
 * Write a single SSE frame. Accepts either a raw string (e.g. "[DONE]") or a JSON-serializable object.
 */
function sseSend(res: express.Response, data: string | Record<string, unknown>) {
  const body = typeof data === "string" ? data : JSON.stringify(data);
  res.write(`data: ${body}\n\n`);
}

/**
 * Helper to clean and extract JSON from AI response
 */
function cleanAndParseJSON<T = any>(text: string, fallback: T): T {
  try {
    let clean = text.trim();
    // Remove markdown code fences if present
    if (clean.startsWith("```")) {
      clean = clean.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }
    // If there's surrounding text, locate outer brackets
    const firstBrace = clean.indexOf("{");
    const lastBrace = clean.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      clean = clean.substring(firstBrace, lastBrace + 1);
    }
    return JSON.parse(clean);
  } catch (err) {
    console.warn("Failed to parse JSON output from AI response:", text);
    return fallback;
  }
}

// -------------------------------------------------------------
// AI API Routes (OpenAI-Compatible)
// -------------------------------------------------------------

/**
 * Health Check & AI Config Status
 */
app.get("/api/health", (req, res) => {
  const { baseUrl, apiKey, model } = resolveAIConfig(req);
  res.json({
    status: "ok",
    hasApiKey: !!apiKey,
    baseUrl,
    defaultModel: model,
    presets: Object.keys(PROVIDER_PRESETS),
  });
});

/**
 * Fetch Models dynamically from OpenAI-compatible provider
 */
app.post("/api/ai/models", async (req, res) => {
  try {
    const { baseUrl, apiKey } = resolveAIConfig(req);

    const modelsUrl = `${baseUrl}/models`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    let rawModels: Array<{ id: string; object?: string; owned_by?: string }> = [];

    try {
      const response = await fetch(modelsUrl, { headers });
      if (response.ok) {
        const data = (await response.json()) as any;
        rawModels = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
      }
    } catch (fetchErr) {
      console.warn("Could not dynamically fetch models from provider, using presets:", fetchErr);
    }

    const modelIds = rawModels.map((m) => m.id);

    // Identify provider presets match
    let matchedPreset = Object.values(PROVIDER_PRESETS).find(
      (p) => baseUrl.toLowerCase().includes(p.baseUrl.toLowerCase()) || p.baseUrl.toLowerCase().includes(baseUrl.toLowerCase())
    );

    // Categorize models
    const categorized = {
      chat: [] as string[],
      fast: [] as string[],
      code: [] as string[],
      embedding: [] as string[],
      all: modelIds,
    };

    if (modelIds.length > 0) {
      modelIds.forEach((id) => {
        const lower = id.toLowerCase();
        if (lower.includes("embed")) {
          categorized.embedding.push(id);
        } else if (lower.includes("code") || lower.includes("coder")) {
          categorized.code.push(id);
          categorized.chat.push(id);
        } else if (
          lower.includes("8b") ||
          lower.includes("mini") ||
          lower.includes("lite") ||
          lower.includes("small") ||
          lower.includes("flash") ||
          lower.includes("instant") ||
          lower.includes("7b")
        ) {
          categorized.fast.push(id);
          categorized.chat.push(id);
        } else {
          categorized.chat.push(id);
        }
      });
    }

    // Merge with preset fallbacks if categorization or fetch was sparse
    const defaultPreset = matchedPreset || PROVIDER_PRESETS.nvidia;
    const finalChat = Array.from(new Set([...categorized.chat, ...defaultPreset.chatModels]));
    const finalFast = Array.from(new Set([...categorized.fast, ...defaultPreset.fastModels]));
    const finalCode = Array.from(new Set([...categorized.code, ...defaultPreset.codeModels]));
    const finalEmbedding = Array.from(new Set([...categorized.embedding, ...defaultPreset.embeddingModels]));

    res.json({
      status: "ok",
      baseUrl,
      models: {
        chat: finalChat,
        fast: finalFast,
        code: finalCode,
        embedding: finalEmbedding,
        all: modelIds.length > 0 ? modelIds : finalChat,
      },
      presets: PROVIDER_PRESETS,
    });
  } catch (error: any) {
    console.error("Fetch models error:", error);
    res.json({
      status: "fallback",
      models: PROVIDER_PRESETS.nvidia,
      presets: PROVIDER_PRESETS,
    });
  }
});

/**
 * 1. AI Text Transformation (Rewrite, Fix Grammar, Summarize, Simplify, etc.)
 */
app.post("/api/ai/transform", async (req, res) => {
  try {
    const { action, text, context, instruction, customPrompt } = req.body;
    if (!text && !context && !customPrompt) {
      return res.status(400).json({ error: "Missing required text or context" });
    }

    const isFastAction = action === "fix_grammar" || action === "make_concise";
    const useStream = req.body?.stream === true;
    const { baseUrl, apiKey, model } = resolveAIConfig(req, isFastAction ? "fast" : "chat");
    if (useStream) startSSE(res);

    const systemPrompt =
      "You are an expert writing assistant in a Markdown notes editor. Output ONLY the transformed result in clean Markdown without conversational preamble, meta remarks, or markdown code fences enclosing the whole answer.";

    let prompt = "";
    switch (action) {
      case "rewrite":
        prompt = `Rewrite the following text to improve clarity, flow, and elegance while preserving original meaning:\n\n${text}`;
        break;
      case "fix_grammar":
        prompt = `Correct all grammar, punctuation, and spelling errors in the following text. Keep the tone and Markdown formatting intact:\n\n${text}`;
        break;
      case "make_concise":
        prompt = `Make the following text more concise, direct, and punchy while retaining essential details:\n\n${text}`;
        break;
      case "make_professional":
        prompt = `Rewrite the following text with a polished, professional, and authoritative tone:\n\n${text}`;
        break;
      case "simplify":
        prompt = `Explain or rewrite the following text in simple, clear, beginner-friendly terms:\n\n${text}`;
        break;
      case "expand":
        prompt = `Elaborate and expand on the following text with insightful details, clear explanations, and structure:\n\n${text}`;
        break;
      case "continue_writing":
        prompt = `Context of the note:\n${context || ""}\n\nContinue writing naturally from where the text ends. Propose the next 1-3 well-structured paragraphs in Markdown:\n\n${text || ""}`;
        break;
      case "translate":
        prompt = `Translate the following text to ${instruction || "Spanish"}, preserving all Markdown syntax, code blocks, and formatting:\n\n${text}`;
        break;
      case "custom":
        prompt = `Instruction: ${customPrompt || instruction}\n\nTarget Text:\n${text || context}`;
        break;
      default:
        prompt = `Improve the following text:\n\n${text}`;
    }

    const result = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      stream: useStream,
      onChunk: useStream ? (delta) => sseSend(res, { delta }) : undefined,
    });

    if (useStream) {
      sseSend(res, { done: true, action, original: text || context || "", modelUsed: model });
      sseSend(res, "[DONE]");
      return res.end();
    }

    res.json({
      result: result.trim(),
      original: text,
      action,
      modelUsed: model,
    });
  } catch (error: any) {
    console.error("AI Transform error:", error);
    if (res.headersSent) return res.end();
    res.status(500).json({ error: error.message || "Failed to perform AI transform" });
  }
});

/**
 * 2. Summarization & Action Item Extraction
 */
app.post("/api/ai/summarize", async (req, res) => {
  try {
    const { noteContent, mode = "standard" } = req.body;
    if (!noteContent) {
      return res.status(400).json({ error: "Missing note content" });
    }

    const { baseUrl, apiKey, model } = resolveAIConfig(req, "chat");
    const useStream = req.body?.stream === true;
    if (useStream) startSSE(res);

    let prompt = "";
    if (mode === "bullets") {
      prompt = `Provide an executive bullet-point summary and key takeaways of this note in Markdown:\n\n${noteContent}`;
    } else if (mode === "actions") {
      prompt = `Extract all actionable tasks, action items, assignees (if any), and decisions from this note as a clean interactive checklist (- [ ] task) in Markdown:\n\n${noteContent}`;
    } else {
      prompt = `Generate a structured executive summary of this note with:
1. Executive Summary (1-2 paragraphs)
2. Key Points (bulleted list)
3. Actionable Takeaways

Note:\n${noteContent}`;
    }

    const summary = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: "You are an analytical knowledge assistant summarizing markdown notes." },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
      stream: useStream,
      onChunk: useStream ? (delta) => sseSend(res, { delta }) : undefined,
    });

    if (useStream) {
      sseSend(res, { done: true, mode, modelUsed: model });
      sseSend(res, "[DONE]");
      return res.end();
    }

    res.json({ summary: summary.trim(), modelUsed: model });
  } catch (error: any) {
    console.error("AI Summarize error:", error);
    if (res.headersSent) return res.end();
    res.status(500).json({ error: error.message || "Failed to summarize note" });
  }
});

/**
 * 3. Smart Metadata (Auto Title, Auto Tags, Category, 1-Line TLDR)
 */
app.post("/api/ai/metadata", async (req, res) => {
  try {
    const { content, currentTitle } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Missing note content" });
    }

    const { baseUrl, apiKey, model } = resolveAIConfig(req, "fast");

    const prompt = `Analyze this markdown note and extract smart metadata.
Current Title: ${currentTitle || "Untitled"}
Note Content:
${content.slice(0, 4000)}

You MUST respond strictly with a valid JSON object matching this schema:
{
  "suggestedTitle": "A concise, descriptive 2-5 word title",
  "suggestedTags": ["tag1", "tag2", "tag3"],
  "category": "Technology/Work/Personal/Ideas/Learning/Architecture",
  "oneLineSummary": "A crisp 1-sentence TL;DR summary"
}

Do NOT wrap the JSON in conversational text or preamble.`;

    const rawResponse = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: "You are a metadata extraction assistant. Output only pure JSON." },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      jsonMode: true,
    });

    const parsed = cleanAndParseJSON(rawResponse, {
      suggestedTitle: currentTitle || "Untitled Note",
      suggestedTags: ["notes"],
      category: "General",
      oneLineSummary: "Markdown note",
    });

    res.json(parsed);
  } catch (error: any) {
    console.error("AI Metadata error:", error);
    res.status(500).json({ error: error.message || "Failed to generate metadata" });
  }
});

/**
 * 4. Ask About Note / Ask My Notes (RAG Knowledge Base)
 */
app.post("/api/ai/ask", async (req, res) => {
  try {
    const { query, activeNote, allNotes = [], isKnowledgeBase = false } = req.body;
    if (!query) {
      return res.status(400).json({ error: "Missing query" });
    }

    const { baseUrl, apiKey, model } = resolveAIConfig(req, "chat");
    const useStream = req.body?.stream === true;
    if (useStream) startSSE(res);

    if (isKnowledgeBase && allNotes.length > 0) {
      // Format notes into knowledge base chunks
      const formattedNotes = allNotes
        .slice(0, 20)
        .map(
          (n: any, idx: number) =>
            `--- Note [${idx + 1}]: "${n.title || "Untitled"}" (ID: ${n.id}) ---\n${(n.content || "").slice(0, 2500)}`
        )
        .join("\n\n");

      const prompt = `You are an AI Personal Knowledge Base Assistant.
The user is asking: "${query}"

Here is the user's personal knowledge base:
${formattedNotes}

Instructions:
1. Synthesize a comprehensive, accurate answer grounded in the user's notes.
2. Explicitly cite which notes you used (e.g. "According to [Docker Commands & Architecture]...").
3. Clearly separate what is in their notes versus general knowledge if extrapolating.
4. Provide structured Markdown with code snippets or lists where helpful.`;

      const answer = await callOpenAIChat({
        baseUrl,
        apiKey,
        model,
        messages: [
          { role: "system", content: "You are a personal knowledge base assistant." },
          { role: "user", content: prompt },
        ],
        temperature: 0.4,
        stream: useStream,
        onChunk: useStream ? (delta) => sseSend(res, { delta }) : undefined,
      });

      if (useStream) {
        sseSend(res, {
          done: true,
          citations: allNotes.slice(0, 4).map((n: any) => ({ id: n.id, title: n.title })),
          modelUsed: model,
        });
        sseSend(res, "[DONE]");
        return res.end();
      }

      return res.json({
        answer: answer.trim(),
        citations: allNotes.slice(0, 4).map((n: any) => ({ id: n.id, title: n.title })),
        modelUsed: model,
      });
    } else {
      // Single Note Q&A
      const noteContext = activeNote ? `Title: ${activeNote.title}\n\nContent:\n${activeNote.content}` : "No note opened.";
      const prompt = `Current Note Context:\n${noteContext}\n\nUser Question: ${query}\n\nAnswer helpfully, accurately, and concisely in Markdown based on this note:`;

      const answer = await callOpenAIChat({
        baseUrl,
        apiKey,
        model,
        messages: [
          { role: "system", content: "You are an intelligent note-taking assistant." },
          { role: "user", content: prompt },
        ],
        temperature: 0.4,
        stream: useStream,
        onChunk: useStream ? (delta) => sseSend(res, { delta }) : undefined,
      });

      if (useStream) {
        sseSend(res, { done: true, modelUsed: model });
        sseSend(res, "[DONE]");
        return res.end();
      }

      return res.json({ answer: answer.trim(), modelUsed: model });
    }
  } catch (error: any) {
    console.error("AI Ask error:", error);
    if (res.headersSent) return res.end();
    res.status(500).json({ error: error.message || "Failed to answer question" });
  }
});

/**
 * 5. Code Assistant (Explain, Debug, Refactor, Document, Tests, Convert)
 */
app.post("/api/ai/code", async (req, res) => {
  try {
    const { code, language, action, targetLanguage } = req.body;
    if (!code) {
      return res.status(400).json({ error: "Missing code snippet" });
    }

    const { baseUrl, apiKey, model } = resolveAIConfig(req, "code");
    const useStream = req.body?.stream === true;
    if (useStream) startSSE(res);

    let prompt = "";
    switch (action) {
      case "explain":
        prompt = `Explain this ${language || "code"} snippet clearly. Break down what each key part or command does in clean Markdown:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
        break;
      case "debug":
        prompt = `Analyze this ${language || "code"} for potential bugs, syntax errors, edge cases, or security flaws. Provide the diagnosed issues and the fixed code in Markdown:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
        break;
      case "refactor":
        prompt = `Refactor this ${language || "code"} for optimal performance, readability, and idiomatic best practices. Provide the refactored code and a brief explanation in Markdown:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
        break;
      case "document":
        prompt = `Generate professional documentation and JSDoc/docstrings for this ${language || "code"} in Markdown:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
        break;
      case "tests":
        prompt = `Generate unit tests for this ${language || "code"} using modern standard testing frameworks in Markdown:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
        break;
      case "convert":
        prompt = `Convert this ${language || "code"} into ${targetLanguage || "Python"}, ensuring idiomatic implementation in Markdown:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
        break;
      default:
        prompt = `Review this code:\n\`\`\`${language || ""}\n${code}\n\`\`\``;
    }

    const result = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: "You are an expert programming and code analysis assistant." },
        { role: "user", content: prompt },
      ],
      temperature: 0.3,
      stream: useStream,
      onChunk: useStream ? (delta) => sseSend(res, { delta }) : undefined,
    });

    if (useStream) {
      sseSend(res, { done: true, action, modelUsed: model });
      sseSend(res, "[DONE]");
      return res.end();
    }

    res.json({ result: result.trim(), modelUsed: model });
  } catch (error: any) {
    console.error("AI Code error:", error);
    if (res.headersSent) return res.end();
    res.status(500).json({ error: error.message || "Failed to process code" });
  }
});

/**
 * 6. Mermaid Architecture & Flowchart Diagram Generator
 */
app.post("/api/ai/diagram", async (req, res) => {
  try {
    const { prompt: userPrompt, noteContent, diagramType = "flowchart" } = req.body;
    const useStream = req.body?.stream === true;
    const { baseUrl, apiKey, model } = resolveAIConfig(req, "chat");
    if (useStream) startSSE(res);

    const prompt = `Create a clean, valid Mermaid.js diagram based on this request and note context:
User Request: ${userPrompt || "Generate a comprehensive diagram for this note"}
Diagram Type Preferred: ${diagramType}
Note Context:
${(noteContent || "").slice(0, 3000)}

Rules:
1. Return ONLY the raw Mermaid diagram syntax (starting with flowchart, sequenceDiagram, classDiagram, graph, erDiagram, or mindmap).
2. Do NOT wrap in markdown \`\`\`mermaid code fences.
3. Ensure syntax is 100% valid and compiles in mermaid.js without error.`;

    const rawResult = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: "You are a Mermaid.js diagram expert. Output only valid Mermaid diagram code without commentary or backticks." },
        { role: "user", content: prompt },
      ],
      temperature: 0.2,
      stream: useStream,
      onChunk: useStream ? (delta) => sseSend(res, { delta }) : undefined,
    });

    let rawDiagram = rawResult.trim();
    rawDiagram = rawDiagram.replace(/^```(?:mermaid)?/i, "").replace(/```$/, "").trim();

    if (useStream) {
      sseSend(res, { done: true, mermaid: rawDiagram, modelUsed: model });
      sseSend(res, "[DONE]");
      return res.end();
    }

    res.json({ mermaid: rawDiagram, modelUsed: model });
  } catch (error: any) {
    console.error("AI Diagram error:", error);
    if (res.headersSent) return res.end();
    res.status(500).json({ error: error.message || "Failed to generate diagram" });
  }
});

/**
 * 7. Study Mode (Flashcards, Quizzes, Key Concepts)
 */
app.post("/api/ai/study", async (req, res) => {
  try {
    const { noteContent } = req.body;
    if (!noteContent) {
      return res.status(400).json({ error: "Missing note content" });
    }

    const { baseUrl, apiKey, model } = resolveAIConfig(req, "chat");

    const prompt = `Generate study materials from this note:
${noteContent.slice(0, 5000)}

You MUST output ONLY a valid JSON object matching this exact schema:
{
  "flashcards": [
    { "front": "Question or Key Term", "back": "Clear answer or definition", "tag": "Category/Topic" }
  ],
  "quiz": [
    {
      "question": "Multiple choice question?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this answer is correct"
    }
  ],
  "keyConcepts": ["Concept 1", "Concept 2", "Concept 3"]
}

Generate 4 to 8 flashcards, 3 to 5 quiz questions, and 3 to 6 key concepts.`;

    const rawResult = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: "You are an educational study material generator. Output strict JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
      jsonMode: true,
    });

    const parsed = cleanAndParseJSON(rawResult, {
      flashcards: [],
      quiz: [],
      keyConcepts: [],
    });

    res.json(parsed);
  } catch (error: any) {
    console.error("AI Study error:", error);
    res.status(500).json({ error: error.message || "Failed to generate study materials" });
  }
});

/**
 * 8. AI Semantic Search & Similarity Ranking
 */
app.post("/api/ai/semantic-search", async (req, res) => {
  try {
    const { query, notes = [] } = req.body;
    if (!query || notes.length === 0) {
      return res.json({ results: [] });
    }

    const { baseUrl, apiKey, model } = resolveAIConfig(req, "fast");

    const prompt = `The user is searching for: "${query}"

Here is a list of notes with IDs and previews:
${notes
  .map(
    (n: any) =>
      `ID: ${n.id}\nTitle: ${n.title}\nTags: ${(n.tags || []).join(", ")}\nExcerpt: ${(n.content || "").slice(0, 300)}`
  )
  .join("\n---\n")}

Rank the notes by semantic relevance to the query. Return ONLY a JSON object:
{
  "rankedIds": [
    { "id": "note-id", "score": 0.95, "matchedConcept": "Brief reason why it matches" }
  ]
}`;

    const rawResult = await callOpenAIChat({
      baseUrl,
      apiKey,
      model,
      messages: [
        { role: "system", content: "You are a semantic search search ranker. Output JSON only." },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      jsonMode: true,
    });

    const parsed = cleanAndParseJSON(rawResult, { rankedIds: [] });
    res.json(parsed);
  } catch (error: any) {
    console.error("AI Semantic Search error:", error);
    res.status(500).json({ error: error.message || "Failed to rank search" });
  }
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Notes Server (OpenAI Compatible) running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
