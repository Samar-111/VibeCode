import {
  readTemplateStructureFromJson,
  saveTemplateStructureToJson,
} from "@/modules/playground/lib/path-to-json";
import { db } from "@/lib/db";
import { templatePaths } from "@/lib/template";
import { currentUser } from "@/modules/auth/actions";
import path from "path";
import fs from "fs/promises";
import os from "os";
import { NextRequest } from "next/server";

const _forceTrace = () => {
  path.join(process.cwd(), "vibecode-starters/react-ts");
  path.join(process.cwd(), "vibecode-starters/nextjs-new");
  path.join(process.cwd(), "vibecode-starters/express-simple");
  path.join(process.cwd(), "vibecode-starters/vue");
  path.join(process.cwd(), "vibecode-starters/hono-nodejs-starter");
  path.join(process.cwd(), "vibecode-starters/angular");
};

void _forceTrace;

function validateJsonStructure(data: unknown): boolean {
  try {
    JSON.parse(JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!id) {
    return Response.json({ error: "Missing playground ID" }, { status: 400 });
  }

  const user = await currentUser();
  if (!user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const playground = await db.playground.findFirst({
    where: {
      id,
      userId: user.id,
    },
  });

  if (!playground) {
    return Response.json({ error: "Playground not found" }, { status: 404 });
  }

  const templateKey = playground.template as keyof typeof templatePaths;
  const templatePath = templatePaths[templateKey];

  if (!templatePath) {
    return Response.json({ error: "Invalid template" }, { status: 404 });
  }

  try {
    const inputPath = path.join(process.cwd(), templatePath);
    const outputFile = path.join(os.tmpdir(), `${templateKey}-${id}.json`);

    await saveTemplateStructureToJson(inputPath, outputFile);
    const result = await readTemplateStructureFromJson(outputFile);

    if (!validateJsonStructure(result.items)) {
      return Response.json(
        { error: "Invalid JSON structure" },
        { status: 500 }
      );
    }

    await fs.unlink(outputFile);

    return Response.json(
      { success: true, templateJson: result },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error generating template JSON:", error);
    return Response.json(
      { error: "Failed to generate template" },
      { status: 500 }
    );
  }
}
