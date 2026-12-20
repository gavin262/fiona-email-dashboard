import { NextResponse } from "next/server";
import { readViewer } from "@/lib/identity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return NextResponse.json(readViewer(request.headers));
}
