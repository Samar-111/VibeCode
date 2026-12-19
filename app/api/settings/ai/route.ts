import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import { decryptSecret, encryptSecret, maskApiKey } from "@/lib/crypto";
import { hasServerEnvAiConfigured } from "@/lib/ai";
import {
  AI_PROVIDERS,
  isAiProviderId,
  validateApiKeyFormat,
  validateOllamaEndpoint,
} from "@/lib/ai-providers";

const updateAiSettingsSchema = z.object({
  preferredProvider: z.enum(["gemini", "openai", "anthropic", "ollama"]),
  preferredModel: z.string().trim().max(100).optional(),
  ollamaEndpoint: z.string().trim().max(300).optional(),
  apiKeys: z
    .object({
      gemini: z.string().nullable().optional(),
      openai: z.string().nullable().optional(),
      anthropic: z.string().nullable().optional(),
    })
    .optional(),
});

export async function GET() {
  const user = await currentUser();
  const envGeminiConfigured = hasServerEnvAiConfigured();

  if (!user?.id) {
    return NextResponse.json({
      authenticated: false,
      guestDemoAiAvailable: envGeminiConfigured,
      preferredProvider: envGeminiConfigured ? "gemini" : "ollama",
      preferredModel: envGeminiConfigured
        ? AI_PROVIDERS.gemini.defaultModel
        : AI_PROVIDERS.ollama.defaultModel,
    });
  }

  try {
    const config = await db.userAiConfig.findUnique({
      where: { userId: user.id },
    });

    const geminiDecrypted = decryptSecret(config?.geminiApiKeyEnc);
    const openaiDecrypted = decryptSecret(config?.openaiApiKeyEnc);
    const anthropicDecrypted = decryptSecret(config?.anthropicApiKeyEnc);

    const preferredProvider =
      config?.preferredProvider && isAiProviderId(config.preferredProvider)
        ? config.preferredProvider
        : "gemini";

    return NextResponse.json({
      authenticated: true,
      preferredProvider,
      preferredModel:
        config?.preferredModel || AI_PROVIDERS[preferredProvider].defaultModel,
      ollamaEndpoint: config?.ollamaEndpoint || "http://localhost:11434",
      providers: {
        gemini: {
          configured: Boolean(geminiDecrypted || envGeminiConfigured),
          source: geminiDecrypted
            ? "user"
            : envGeminiConfigured
            ? "server"
            : "none",
          maskedKey: maskApiKey(geminiDecrypted),
        },
        openai: {
          configured: Boolean(openaiDecrypted),
          source: openaiDecrypted ? "user" : "none",
          maskedKey: maskApiKey(openaiDecrypted),
        },
        anthropic: {
          configured: Boolean(anthropicDecrypted),
          source: anthropicDecrypted ? "user" : "none",
          maskedKey: maskApiKey(anthropicDecrypted),
        },
        ollama: {
          configured: true,
          source: "local",
          maskedKey: null,
        },
      },
    });
  } catch (error) {
    console.error("Failed to fetch AI settings:", error);
    return NextResponse.json(
      { error: "Unable to load AI configuration." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const user = await currentUser();
  if (!user?.id) {
    return NextResponse.json(
      { error: "Please sign in or create an account to save API credentials." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateAiSettingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid AI settings payload.",
        },
        { status: 400 }
      );
    }

    const { preferredProvider, preferredModel, ollamaEndpoint, apiKeys } =
      parsed.data;

    const endpointCheck = validateOllamaEndpoint(ollamaEndpoint || "");
    if (!endpointCheck.valid) {
      return NextResponse.json({ error: endpointCheck.error }, { status: 400 });
    }

    const existing = await db.userAiConfig.findUnique({
      where: { userId: user.id },
    });

    let geminiApiKeyEnc = existing?.geminiApiKeyEnc ?? null;
    let openaiApiKeyEnc = existing?.openaiApiKeyEnc ?? null;
    let anthropicApiKeyEnc = existing?.anthropicApiKeyEnc ?? null;

    if (apiKeys) {
      if (apiKeys.gemini === null) {
        geminiApiKeyEnc = null;
      } else if (typeof apiKeys.gemini === "string" && apiKeys.gemini.trim()) {
        const check = validateApiKeyFormat("gemini", apiKeys.gemini);
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        geminiApiKeyEnc = encryptSecret(apiKeys.gemini.trim());
      }

      if (apiKeys.openai === null) {
        openaiApiKeyEnc = null;
      } else if (typeof apiKeys.openai === "string" && apiKeys.openai.trim()) {
        const check = validateApiKeyFormat("openai", apiKeys.openai);
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        openaiApiKeyEnc = encryptSecret(apiKeys.openai.trim());
      }

      if (apiKeys.anthropic === null) {
        anthropicApiKeyEnc = null;
      } else if (
        typeof apiKeys.anthropic === "string" &&
        apiKeys.anthropic.trim()
      ) {
        const check = validateApiKeyFormat("anthropic", apiKeys.anthropic);
        if (!check.valid) {
          return NextResponse.json({ error: check.error }, { status: 400 });
        }
        anthropicApiKeyEnc = encryptSecret(apiKeys.anthropic.trim());
      }
    }

    const updated = await db.userAiConfig.upsert({
      where: { userId: user.id },
      update: {
        preferredProvider,
        preferredModel:
          preferredModel || AI_PROVIDERS[preferredProvider].defaultModel,
        ollamaEndpoint: endpointCheck.normalized,
        geminiApiKeyEnc,
        openaiApiKeyEnc,
        anthropicApiKeyEnc,
      },
      create: {
        userId: user.id,
        preferredProvider,
        preferredModel:
          preferredModel || AI_PROVIDERS[preferredProvider].defaultModel,
        ollamaEndpoint: endpointCheck.normalized,
        geminiApiKeyEnc,
        openaiApiKeyEnc,
        anthropicApiKeyEnc,
      },
    });

    const geminiDecrypted = decryptSecret(updated.geminiApiKeyEnc);
    const openaiDecrypted = decryptSecret(updated.openaiApiKeyEnc);
    const anthropicDecrypted = decryptSecret(updated.anthropicApiKeyEnc);
    const envGeminiConfigured = hasServerEnvAiConfigured();

    return NextResponse.json({
      success: true,
      preferredProvider: updated.preferredProvider,
      preferredModel: updated.preferredModel,
      ollamaEndpoint: updated.ollamaEndpoint || "http://localhost:11434",
      providers: {
        gemini: {
          configured: Boolean(geminiDecrypted || envGeminiConfigured),
          source: geminiDecrypted
            ? "user"
            : envGeminiConfigured
            ? "server"
            : "none",
          maskedKey: maskApiKey(geminiDecrypted),
        },
        openai: {
          configured: Boolean(openaiDecrypted),
          source: openaiDecrypted ? "user" : "none",
          maskedKey: maskApiKey(openaiDecrypted),
        },
        anthropic: {
          configured: Boolean(anthropicDecrypted),
          source: anthropicDecrypted ? "user" : "none",
          maskedKey: maskApiKey(anthropicDecrypted),
        },
        ollama: {
          configured: true,
          source: "local",
          maskedKey: null,
        },
      },
    });
  } catch (error) {
    console.error("Failed to save AI settings:", error);
    return NextResponse.json(
      { error: "Unable to save AI settings." },
      { status: 500 }
    );
  }
}
