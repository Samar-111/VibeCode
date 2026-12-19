export type AiProviderId = "gemini" | "openai" | "anthropic" | "ollama";

export interface AiProviderDefinition {
  id: AiProviderId;
  name: string;
  description: string;
  requiresKey: boolean;
  keyPlaceholder: string;
  defaultModel: string;
  models: string[];
}

export const AI_PROVIDERS: Record<AiProviderId, AiProviderDefinition> = {
  gemini: {
    id: "gemini",
    name: "Google Gemini",
    description: "Fast reasoning and code generation via Google AI Studio",
    requiresKey: true,
    keyPlaceholder: "AIza...",
    defaultModel: "gemini-2.5-flash",
    models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"],
  },
  openai: {
    id: "openai",
    name: "OpenAI",
    description: "GPT-4o series models via OpenAI API",
    requiresKey: true,
    keyPlaceholder: "sk-...",
    defaultModel: "gpt-4o-mini",
    models: ["gpt-4o-mini", "gpt-4o", "o3-mini"],
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic Claude",
    description: "Claude models via Anthropic Messages API",
    requiresKey: true,
    keyPlaceholder: "sk-ant-...",
    defaultModel: "claude-3-5-sonnet-latest",
    models: ["claude-3-5-sonnet-latest", "claude-3-5-haiku-latest"],
  },
  ollama: {
    id: "ollama",
    name: "Ollama (Local)",
    description: "Privacy-first local LLMs running on your machine",
    requiresKey: false,
    keyPlaceholder: "",
    defaultModel: "codellama:latest",
    models: ["codellama:latest", "llama3.2:latest", "qwen2.5-coder:latest"],
  },
};

export const AI_PROVIDER_LIST: AiProviderDefinition[] = [
  AI_PROVIDERS.gemini,
  AI_PROVIDERS.openai,
  AI_PROVIDERS.anthropic,
  AI_PROVIDERS.ollama,
];

export function isAiProviderId(value: string): value is AiProviderId {
  return value in AI_PROVIDERS;
}

export function validateApiKeyFormat(
  provider: Exclude<AiProviderId, "ollama">,
  apiKey: string
): { valid: boolean; error?: string } {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { valid: false, error: "API key cannot be empty." };
  }
  if (trimmed.length < 20 || trimmed.length > 300) {
    return {
      valid: false,
      error: "API key length looks invalid (expected between 20 and 300 characters).",
    };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, error: "API key must not contain whitespace." };
  }

  if (provider === "gemini" && !trimmed.startsWith("AIza")) {
    return {
      valid: false,
      error: "Google Gemini API keys typically start with 'AIza'.",
    };
  }

  if (provider === "openai" && !trimmed.startsWith("sk-")) {
    return {
      valid: false,
      error: "OpenAI API keys typically start with 'sk-'.",
    };
  }

  if (provider === "anthropic" && !trimmed.startsWith("sk-ant-")) {
    return {
      valid: false,
      error: "Anthropic API keys typically start with 'sk-ant-'.",
    };
  }

  return { valid: true };
}

export function validateOllamaEndpoint(endpoint: string): {
  valid: boolean;
  normalized?: string;
  error?: string;
} {
  const trimmed = endpoint.trim();
  if (!trimmed) {
    return { valid: true, normalized: "http://localhost:11434" };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        valid: false,
        error: "Ollama endpoint must use http:// or https:// protocol.",
      };
    }
    return { valid: true, normalized: trimmed.replace(/\/+$/, "") };
  } catch {
    return {
      valid: false,
      error: "Please enter a valid URL (for example, http://localhost:11434).",
    };
  }
}
