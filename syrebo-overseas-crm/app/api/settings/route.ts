import { NextResponse } from "next/server";
import {
  restoreDefaultDictionaries,
  restoreDefaultGrades,
  restoreDefaultReminders,
} from "@/lib/db";
import {
  getSettings,
  saveCustomField,
  updateGrades,
  updateReminders,
  upsertDictItem,
} from "@/lib/store";
import type { CustomField, DictCategory, GradeRule, ReminderRules } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getSettings());
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as {
      grades?: GradeRule[];
      reminders?: ReminderRules;
      restoreDefaults?: boolean;
    };
    if (body.restoreDefaults) {
      restoreDefaultGrades();
      restoreDefaultReminders();
      restoreDefaultDictionaries();
      return NextResponse.json(getSettings());
    }
    if (body.grades) updateGrades(body.grades);
    if (body.reminders) updateReminders(body.reminders);
    return NextResponse.json(getSettings());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "保存设置失败" },
      { status: 400 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      kind: "dict" | "field";
      dict?: {
        id?: number;
        category: DictCategory;
        value: string;
        label?: string;
        active?: boolean;
        sortOrder?: number;
      };
      field?: {
        id?: number;
        key?: string;
        label: string;
        fieldType: CustomField["fieldType"];
        options?: string[];
        required?: boolean;
        showInList?: boolean;
        active?: boolean;
      };
    };
    if (body.kind === "dict" && body.dict) {
      upsertDictItem(body.dict);
    } else if (body.kind === "field" && body.field) {
      saveCustomField(body.field);
    } else {
      return NextResponse.json({ error: "请求无效" }, { status: 400 });
    }
    return NextResponse.json(getSettings());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "保存失败" },
      { status: 400 },
    );
  }
}
