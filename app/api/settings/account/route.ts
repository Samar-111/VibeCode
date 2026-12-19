import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/modules/auth/actions";

const updateAccountSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60).optional(),
  editorPreferences: z
    .object({
      fontSize: z.number().int().min(12).max(22),
      tabSize: z.union([z.literal(2), z.literal(4)]),
      wordWrap: z.enum(["on", "off"]),
      minimap: z.boolean(),
      inlineSuggestions: z.boolean(),
    })
    .optional(),
});

export async function GET() {
  const user = await currentUser();
  if (!user?.id) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  try {
    const accountUser = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        editorPreferences: true,
        createdAt: true,
        accounts: {
          select: {
            provider: true,
          },
        },
      },
    });

    if (!accountUser) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    return NextResponse.json({ user: accountUser });
  } catch (error) {
    console.error("Error fetching account settings:", error);
    return NextResponse.json(
      { error: "Unable to load account settings" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await currentUser();
  if (!user?.id) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = updateAccountSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid account update payload",
        },
        { status: 400 }
      );
    }

    const updated = await db.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.editorPreferences !== undefined
          ? { editorPreferences: parsed.data.editorPreferences }
          : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        editorPreferences: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Error updating account settings:", error);
    return NextResponse.json(
      { error: "Failed to update account settings" },
      { status: 500 }
    );
  }
}
