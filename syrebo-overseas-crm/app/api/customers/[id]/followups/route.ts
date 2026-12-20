import { NextResponse } from "next/server";
import { readViewer } from "@/lib/identity";
import { addFollowup, getCustomer, listFollowups } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const customer = getCustomer(Number(id));
  if (!customer) return NextResponse.json({ error: "客户不存在" }, { status: 404 });
  return NextResponse.json({ followups: listFollowups(customer.id) });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as {
      happenedAt?: string;
      method?: string;
      direction?: "outbound" | "inbound";
      summary?: string;
      nextAction?: string;
    };
    const viewer = readViewer(request.headers);
    const customer = addFollowup(Number(id), {
      ...body,
      createdBy: viewer.name,
    });
    if (!customer) return NextResponse.json({ error: "客户不存在" }, { status: 404 });
    return NextResponse.json({ customer, followups: listFollowups(customer.id) });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "记录跟进失败" },
      { status: 400 },
    );
  }
}
