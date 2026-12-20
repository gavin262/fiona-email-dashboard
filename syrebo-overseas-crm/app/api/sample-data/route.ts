import { NextResponse } from "next/server";
import { clearSampleData, restoreSampleData } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { action?: string };
  if (body.action === "restore") {
    restoreSampleData();
    return NextResponse.json({ ok: true, action: "restore" });
  }
  const result = clearSampleData();
  return NextResponse.json({ ok: true, ...result });
}
