import type { CustomerComputed, GradeCode } from "./types";

const HEADERS = [
  "orgName",
  "contactName",
  "title",
  "country",
  "timezone",
  "email",
  "phone",
  "customerType",
  "grade",
  "source",
  "products",
  "owner",
  "stage",
  "inquiryAt",
  "firstReplyAt",
  "lastContactAt",
  "nextFollowupAt",
  "nextAction",
  "amount",
  "currency",
  "repurchaseStatus",
  "repurchaseCount",
  "lastRepurchaseAt",
  "marketingConsent",
  "notes",
  "aFrequencyDays",
  "aFocus",
  "isSample",
];

function escapeCsv(value: unknown) {
  const text = value == null ? "" : String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function customersToCsv(customers: CustomerComputed[]) {
  const lines = [HEADERS.join(",")];
  for (const item of customers) {
    lines.push(
      [
        item.orgName,
        item.contactName,
        item.title,
        item.country,
        item.timezone,
        item.email,
        item.phone,
        item.customerType,
        item.grade,
        item.source,
        item.products.join("|"),
        item.owner,
        item.stage,
        item.inquiryAt,
        item.firstReplyAt,
        item.lastContactAt,
        item.nextFollowupAt,
        item.nextAction,
        item.amount,
        item.currency,
        item.repurchaseStatus,
        item.repurchaseCount,
        item.lastRepurchaseAt,
        item.marketingConsent,
        item.notes,
        item.aFrequencyDays,
        item.aFocus,
        item.isSample ? "示例数据" : "",
      ]
        .map(escapeCsv)
        .join(","),
    );
  }
  return lines.join("\n");
}

export function parseCsv(text: string) {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(current);
      current = "";
    } else if (char === "\n") {
      row.push(current);
      rows.push(row);
      row = [];
      current = "";
    } else if (char !== "\r") {
      current += char;
    }
  }
  if (current || row.length) {
    row.push(current);
    rows.push(row);
  }
  const [header, ...body] = rows.filter((item) => item.some((cell) => cell.trim()));
  if (!header) return [];
  return body.map((cells) => {
    const record: Record<string, string> = {};
    header.forEach((key, index) => {
      record[key.trim()] = cells[index] ?? "";
    });
    return {
      orgName: record.orgName,
      contactName: record.contactName,
      title: record.title,
      country: record.country,
      timezone: record.timezone,
      email: record.email,
      phone: record.phone,
      customerType: record.customerType,
      grade: (["A", "B", "C", "D", "E"].includes(record.grade)
        ? record.grade
        : "C") as GradeCode,
      source: record.source,
      products: record.products ? record.products.split("|").filter(Boolean) : [],
      owner: record.owner,
      stage: record.stage,
      inquiryAt: record.inquiryAt || null,
      firstReplyAt: record.firstReplyAt || null,
      lastContactAt: record.lastContactAt || null,
      nextFollowupAt: record.nextFollowupAt || null,
      nextAction: record.nextAction,
      amount: record.amount ? Number(record.amount) : null,
      currency: record.currency,
      repurchaseStatus: record.repurchaseStatus,
      repurchaseCount: record.repurchaseCount ? Number(record.repurchaseCount) : 0,
      lastRepurchaseAt: record.lastRepurchaseAt || null,
      marketingConsent: record.marketingConsent,
      notes: record.notes,
      aFrequencyDays: record.aFrequencyDays ? Number(record.aFrequencyDays) : null,
      aFocus: record.aFocus,
      isSample: record.isSample === "示例数据" || record.isSample === "1",
    };
  });
}
