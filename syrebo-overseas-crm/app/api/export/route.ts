import { NextResponse } from "next/server";
import { customersToCsv } from "@/lib/csv";
import { exportPayload, listCustomers } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const format = new URL(request.url).searchParams.get("format") || "json";
  if (format === "csv") {
    return new NextResponse(customersToCsv(listCustomers()), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=syrebo-customers.csv",
      },
    });
  }
  return NextResponse.json(exportPayload());
}
