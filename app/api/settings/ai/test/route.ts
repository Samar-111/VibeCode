import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";
import { decryptSecret } from "@/lib/crypto";
import { testAiProviderConnection } from "@/lib/ai";
import {
  validateApiKeyFormat,
  validateOllamaEndpoint,
} from "@/lib/ai-providers";

const testConnectionSchema = z.object({
  provider: z.enum(["gemini", "openai", "anthropic", "ollama"]),
  model: z.string().trim().max(100).optional(),
  apiKey: z.string().optional(),
  ollamaEndpoint: z.string().trim().max(300).optional(),
});

export async function POST(req: NextRequest) {
  const user = await currentUser();
  if (!user?.id) {
    return NextResponse.json(
      { error: "Please sign in to test AI provider credentials." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = testConnectionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid test connection request." },
        { status: 400 }
      );
    }

    const { provider, model, apiKey, ollamaEndpoint } = parsed.data;

    if (provider === "ollama") {
      const endpointCheck = validateOllamaEndpoint(ollamaEndpoint || "");
      if (!endpointCheck.valid) {
        return NextResponse.json(
          { ok: false, message: endpointCheck.error },
          { status: 400 }
        );
      }
      const result = await testAiProviderConnection({
        provider: "ollama",
        model,
        ollamaEndpoint: endpointCheck.normalized,
      });
      return NextResponse.json(result, { status: result.ok ? 200 : 400 });
    }

    let resolvedKey = apiKey?.trim() || "";

    if (resolvedKey) {
      const check = validateApiKeyFormat(provider, resolvedKey);
      if (!check.valid) {
        return NextResponse.json(
          { ok: false, message: check.error },
          { status: 400 }
        );
      }
    } else {
      const config = await db.userAiConfig.findUnique({
        where: { userId: user.id },
      });

      const encrypted =
        provider === "gemini"
          ? config?.geminiApiKeyEnc
          : provider === "openai"
          ? config?.openaiApiKeyEnc
          : config?.anthropicApiKeyEnc;

      resolvedKey = decryptSecret(encrypted) || "";
    }

    if (!resolvedKey) {
      return NextResponse.json(
        {
          ok: false,
          message: "Please enter an API key before testing the connection.",
        },
        { status: 400 }
      );
    }

    const result = await testAiProviderConnection({
      provider,
      model,
      apiKey: resolvedKey,
    });

    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (error) {
    console.error("Failed to test AI connection:", error);
    return NextResponse.json(
      { ok: false, message: "Connection test failed unexpectedly." },
      { status: 500 }
    );
  }
}
