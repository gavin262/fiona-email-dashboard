import { NextResponse } from "next/server";
import { customersToCsv, parseCsv } from "@/lib/csv";
import { filterCustomers, queryFromUrl } from "@/lib/query";
import { createCustomer, importCustomers, listCustomers } from "@/lib/store";
import type { CustomerInput } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const query = queryFromUrl(request.url);
    const customers = filterCustomers(listCustomers(), query);
    const format = new URL(request.url).searchParams.get("format");
    if (format === "csv") {
      return new NextResponse(customersToCsv(customers), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": "attachment; filename=syrebo-customers.csv",
        },
      });
    }
    if (format === "json") {
      return NextResponse.json({ customers });
    }
    return NextResponse.json({ customers, total: customers.length });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "读取客户失败" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CustomerInput;
    const customer = createCustomer(body);
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "创建客户失败" },
      { status: 400 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("text/csv")) {
      const text = await request.text();
      const rows = parseCsv(text);
      return NextResponse.json(importCustomers(rows));
    }
    const body = (await request.json()) as {
      customers?: Array<CustomerInput & { followups?: [] }>;
    };
    if (!Array.isArray(body.customers)) {
      return NextResponse.json({ error: "导入数据格式不正确" }, { status: 400 });
    }
    return NextResponse.json(importCustomers(body.customers));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "导入失败" },
      { status: 400 },
    );
  }
}
