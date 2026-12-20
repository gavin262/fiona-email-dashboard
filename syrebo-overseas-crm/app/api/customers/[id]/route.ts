import { NextResponse } from "next/server";
import { deleteCustomer, getCustomer, listFollowups, updateCustomer } from "@/lib/store";
import type { CustomerInput } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const customer = getCustomer(Number(id));
  if (!customer) return NextResponse.json({ error: "客户不存在" }, { status: 404 });
  return NextResponse.json({ customer, followups: listFollowups(customer.id) });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const body = (await request.json()) as CustomerInput;
    const customer = updateCustomer(Number(id), body);
    if (!customer) return NextResponse.json({ error: "客户不存在" }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "更新失败" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ok = deleteCustomer(Number(id));
  if (!ok) return NextResponse.json({ error: "客户不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
