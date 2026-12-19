import { createDefaultDemoTemplate } from "@/modules/playground/lib/demo-template";

export async function GET() {
  const templateJson = createDefaultDemoTemplate();
  return Response.json({ success: true, templateJson }, { status: 200 });
}
