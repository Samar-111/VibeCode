import { NextRequest, NextResponse } from "next/server";
import { AiNotConfiguredError, generateChatResponse } from "@/lib/ai";
import { currentUser } from "@/modules/auth/actions";
import { checkRateLimit, getGuestRateLimitKey } from "@/lib/rate-limit";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequest {
  message: string;
  history: ChatMessage[];
  provider?: string;
  model?: string;
}

export async function POST(req: NextRequest) {
  try {
    const user = await currentUser();
    const isGuest = !user?.id;

    if (isGuest) {
      const rateLimit = checkRateLimit(
        getGuestRateLimitKey(req, "chat"),
        15,
        15 * 60 * 1000
      );
      if (!rateLimit.allowed) {
        return NextResponse.json(
          {
            error: `Guest AI limit reached. Try again in ${rateLimit.resetInSeconds}s or sign up for full access.`,
            code: "RATE_LIMITED",
          },
          { status: 429 }
        );
      }
    }

    const body: ChatRequest = await req.json();
    const { message, history = [], provider, model } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required and must be a string" },
        { status: 400 }
      );
    }

    if (isGuest && message.length > 4000) {
      return NextResponse.json(
        {
          error:
            "Guest prompts are limited to 4,000 characters. Sign up to send longer messages.",
        },
        { status: 400 }
      );
    }

    const validHistory = Array.isArray(history)
      ? history.filter(
          (msg) =>
            msg &&
            typeof msg === "object" &&
            typeof msg.role === "string" &&
            typeof msg.content === "string" &&
            ["user", "assistant"].includes(msg.role)
        )
      : [];

    const recentHistory = validHistory.slice(-10);

    const messages: ChatMessage[] = [
      ...recentHistory,
      { role: "user", content: message },
    ];

    const systemPrompt = `You are a helpful AI coding assistant. You help developers with:
- Code explanations and debugging
- Best practices and architecture advice
- Writing clean, efficient code
- Troubleshooting errors
- Code reviews and optimizations

Always provide clear, practical answers. Use proper code formatting when showing examples.`;

    const result = await generateChatResponse(messages, systemPrompt, {
      temperature: 0.7,
      maxTokens: 1000,
      userId: user?.id ?? null,
      provider: isGuest ? undefined : provider,
      model: isGuest ? undefined : model,
    });

    return NextResponse.json({
      response: result.response,
      provider: result.provider,
      model: result.model,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    console.error("Chat API Error:", error);
    return NextResponse.json(
      {
        error: "Failed to generate AI response",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
