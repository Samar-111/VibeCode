import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";
import { AI_PROVIDERS, type AiProviderId, isAiProviderId } from "@/lib/ai-providers";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ResolvedAiRuntime {
  provider: AiProviderId;
  model: string;
  geminiKey: string | null;
  openaiKey: string | null;
  anthropicKey: string | null;
  ollamaEndpoint: string;
}

export class AiNotConfiguredError extends Error {
  code = "AI_NOT_CONFIGURED";
  constructor(message: string) {
    super(message);
    this.name = "AiNotConfiguredError";
  }
}

const DEFAULT_OLLAMA_ENDPOINT = "http://localhost:11434";

function getEnvGeminiKey(): string | null {
  const envKey = process.env.GEMINI_API_KEY;
  if (!envKey || envKey === "dummy" || envKey.trim() === "") {
    return null;
  }
  return envKey.trim();
}

function cleanSuggestion(text: string): string {
  if (!text) return "";
  let cleaned = text;
  if (cleaned.includes("```")) {
    const codeMatch = cleaned.match(/```[\w]*\n?([\s\S]*?)```/);
    cleaned = codeMatch ? codeMatch[1].trim() : cleaned;
  }
  return cleaned.trim();
}

async function resolveAiRuntime(
  userId?: string | null,
  preferredOverride?: { provider?: string; model?: string }
): Promise<ResolvedAiRuntime> {
  const envGeminiKey = getEnvGeminiKey();

  if (!userId) {
    const requestedProvider =
      preferredOverride?.provider && isAiProviderId(preferredOverride.provider)
        ? preferredOverride.provider
        : envGeminiKey
        ? "gemini"
        : "ollama";

    return {
      provider: requestedProvider,
      model:
        preferredOverride?.model?.trim() ||
        AI_PROVIDERS[requestedProvider].defaultModel,
      geminiKey: envGeminiKey,
      openaiKey: null,
      anthropicKey: null,
      ollamaEndpoint: DEFAULT_OLLAMA_ENDPOINT,
    };
  }

  const userConfig = await db.userAiConfig.findUnique({
    where: { userId },
  });

  const configuredProvider: AiProviderId =
    preferredOverride?.provider && isAiProviderId(preferredOverride.provider)
      ? preferredOverride.provider
      : userConfig?.preferredProvider && isAiProviderId(userConfig.preferredProvider)
      ? userConfig.preferredProvider
      : "gemini";

  const model =
    preferredOverride?.model?.trim() ||
    userConfig?.preferredModel?.trim() ||
    AI_PROVIDERS[configuredProvider].defaultModel;

  return {
    provider: configuredProvider,
    model,
    geminiKey: decryptSecret(userConfig?.geminiApiKeyEnc) || envGeminiKey,
    openaiKey: decryptSecret(userConfig?.openaiApiKeyEnc),
    anthropicKey: decryptSecret(userConfig?.anthropicApiKeyEnc),
    ollamaEndpoint:
      userConfig?.ollamaEndpoint?.trim() || DEFAULT_OLLAMA_ENDPOINT,
  };
}

async function callGemini(
  apiKey: string,
  model: string,
  contents: { role?: string; parts: { text: string }[] }[],
  systemInstruction?: string,
  temperature = 0.7,
  maxTokens = 1000
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const body = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
    },
    ...(systemInstruction
      ? {
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
        }
      : {}),
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini API returned an empty response");
  }
  return text;
}

async function callOpenAI(
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  temperature = 0.7,
  maxTokens = 1000
): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API returned status ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("OpenAI API returned an empty response");
  }
  return text;
}

async function callAnthropic(
  apiKey: string,
  model: string,
  messages: ChatMessage[],
  systemPrompt?: string,
  temperature = 0.7,
  maxTokens = 1000
): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      temperature,
      ...(systemPrompt ? { system: systemPrompt } : {}),
      messages: messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.content,
        })),
    }),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API returned status ${response.status}`);
  }

  const data = await response.json();
  const text = data.content?.[0]?.text;
  if (!text) {
    throw new Error("Anthropic API returned an empty response");
  }
  return text;
}

async function callOllama(
  endpoint: string,
  model: string,
  prompt: string,
  temperature = 0.7,
  maxTokens = 1000
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(`${endpoint}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: {
          temperature,
          num_predict: maxTokens,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama service returned status ${response.status}`);
    }

    const data = await response.json();
    return data.response || "";
  } finally {
    clearTimeout(timeout);
  }
}

async function executeCompletion(
  runtime: ResolvedAiRuntime,
  messages: ChatMessage[],
  systemPrompt?: string,
  temperature = 0.7,
  maxTokens = 1000
): Promise<{ text: string; provider: AiProviderId; model: string }> {
  const provider = runtime.provider;
  const model = runtime.model;

  if (provider === "gemini" && runtime.geminiKey) {
    const geminiContents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
    const text = await callGemini(
      runtime.geminiKey,
      model,
      geminiContents,
      systemPrompt,
      temperature,
      maxTokens
    );
    return { text, provider: "gemini", model };
  }

  if (provider === "openai" && runtime.openaiKey) {
    const allMessages: ChatMessage[] = systemPrompt
      ? [{ role: "system", content: systemPrompt }, ...messages]
      : messages;
    const text = await callOpenAI(
      runtime.openaiKey,
      model,
      allMessages,
      temperature,
      maxTokens
    );
    return { text, provider: "openai", model };
  }

  if (provider === "anthropic" && runtime.anthropicKey) {
    const text = await callAnthropic(
      runtime.anthropicKey,
      model,
      messages,
      systemPrompt,
      temperature,
      maxTokens
    );
    return { text, provider: "anthropic", model };
  }

  if (provider === "ollama") {
    const ollamaPrompt =
      [
        systemPrompt ? `system: ${systemPrompt}` : "",
        ...messages.map((msg) => `${msg.role}: ${msg.content}`),
      ]
        .filter(Boolean)
        .join("\n\n") + "\n\nassistant:";
    try {
      const text = await callOllama(
        runtime.ollamaEndpoint,
        model,
        ollamaPrompt,
        temperature,
        maxTokens
      );
      return { text, provider: "ollama", model };
    } catch {
      throw new AiNotConfiguredError(
        "AI provider is not configured and local Ollama is unreachable. Sign in and configure an API key in Settings -> API, or start Ollama locally."
      );
    }
  }

  if (runtime.geminiKey) {
    const fallbackModel = AI_PROVIDERS.gemini.defaultModel;
    const geminiContents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
    const text = await callGemini(
      runtime.geminiKey,
      fallbackModel,
      geminiContents,
      systemPrompt,
      temperature,
      maxTokens
    );
    return { text, provider: "gemini", model: fallbackModel };
  }

  const fallbackPrompt =
    [
      systemPrompt ? `system: ${systemPrompt}` : "",
      ...messages.map((msg) => `${msg.role}: ${msg.content}`),
    ]
      .filter(Boolean)
      .join("\n\n") + "\n\nassistant:";

  try {
    const fallbackModel = AI_PROVIDERS.ollama.defaultModel;
    const text = await callOllama(
      runtime.ollamaEndpoint,
      fallbackModel,
      fallbackPrompt,
      temperature,
      maxTokens
    );
    return { text, provider: "ollama", model: fallbackModel };
  } catch {
    throw new AiNotConfiguredError(
      "No AI API key is configured and local Ollama is unavailable. Configure an AI provider in API Settings or start Ollama locally."
    );
  }
}

export async function generateText(
  prompt: string,
  options: {
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    userId?: string | null;
  } = {}
): Promise<string> {
  const { temperature = 0.7, maxTokens = 300, systemPrompt, userId } = options;
  const runtime = await resolveAiRuntime(userId);
  const result = await executeCompletion(
    runtime,
    [{ role: "user", content: prompt }],
    systemPrompt,
    temperature,
    maxTokens
  );
  return cleanSuggestion(result.text);
}

export async function generateChatResponse(
  messages: ChatMessage[],
  systemPrompt?: string,
  options: {
    temperature?: number;
    maxTokens?: number;
    userId?: string | null;
    provider?: string;
    model?: string;
  } = {}
): Promise<{ response: string; provider: AiProviderId; model: string }> {
  const { temperature = 0.7, maxTokens = 1000, userId, provider, model } = options;
  const runtime = await resolveAiRuntime(userId, { provider, model });
  const result = await executeCompletion(
    runtime,
    messages,
    systemPrompt,
    temperature,
    maxTokens
  );
  return {
    response: result.text.trim(),
    provider: result.provider,
    model: result.model,
  };
}

export async function testAiProviderConnection(params: {
  provider: AiProviderId;
  model?: string;
  apiKey?: string;
  ollamaEndpoint?: string;
}): Promise<{ ok: boolean; message: string }> {
  const model = params.model?.trim() || AI_PROVIDERS[params.provider].defaultModel;

  try {
    if (params.provider === "gemini") {
      if (!params.apiKey) {
        return { ok: false, message: "Gemini API key is missing." };
      }
      await callGemini(
        params.apiKey,
        model,
        [{ role: "user", parts: [{ text: "Reply with OK" }] }],
        undefined,
        0,
        10
      );
      return { ok: true, message: `Connected to Google Gemini (${model}).` };
    }

    if (params.provider === "openai") {
      if (!params.apiKey) {
        return { ok: false, message: "OpenAI API key is missing." };
      }
      await callOpenAI(
        params.apiKey,
        model,
        [{ role: "user", content: "Reply with OK" }],
        0,
        10
      );
      return { ok: true, message: `Connected to OpenAI (${model}).` };
    }

    if (params.provider === "anthropic") {
      if (!params.apiKey) {
        return { ok: false, message: "Anthropic API key is missing." };
      }
      await callAnthropic(
        params.apiKey,
        model,
        [{ role: "user", content: "Reply with OK" }],
        undefined,
        0,
        10
      );
      return { ok: true, message: `Connected to Anthropic Claude (${model}).` };
    }

    const endpoint = params.ollamaEndpoint || DEFAULT_OLLAMA_ENDPOINT;
    const response = await fetch(`${endpoint}/api/tags`);
    if (!response.ok) {
      return {
        ok: false,
        message: `Ollama responded with status ${response.status}.`,
      };
    }
    return {
      ok: true,
      message: `Connected to local Ollama at ${endpoint}.`,
    };
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Unable to reach provider";
    return {
      ok: false,
      message: `Connection failed: ${reason}. Verify your key, model, or endpoint.`,
    };
  }
}

export function hasServerEnvAiConfigured(): boolean {
  return getEnvGeminiKey() !== null;
}
