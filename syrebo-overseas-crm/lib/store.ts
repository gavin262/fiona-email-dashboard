import { getDb, getMeta, setMeta } from "./db";
import {
  computeCustomer,
  computeNextFollowup,
  nowIso,
  resolveOwner,
} from "./rules";
import type {
  AlertSummary,
  CustomField,
  CustomerComputed,
  CustomerInput,
  CustomerRecord,
  DictCategory,
  DictItem,
  Followup,
  GradeCode,
  GradeRule,
  ReminderRules,
  SettingsPayload,
} from "./types";
import { seedSampleData } from "./seed";

type CustomerRow = {
  id: number;
  org_name: string;
  contact_name: string;
  title: string;
  country: string;
  timezone: string;
  email: string;
  phone: string;
  customer_type: string;
  grade: GradeCode;
  source: string;
  products_json: string;
  owner: string;
  stage: string;
  inquiry_at: string | null;
  first_reply_at: string | null;
  last_contact_at: string | null;
  next_followup_at: string | null;
  next_followup_manual: number;
  next_action: string;
  amount: number | null;
  currency: string;
  repurchase_status: string;
  repurchase_count: number;
  last_repurchase_at: string | null;
  marketing_consent: string;
  notes: string;
  a_frequency_days: number | null;
  a_focus: string;
  is_sample: number;
  created_at: string;
  updated_at: string;
};

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function getGrades(): GradeRule[] {
  const rows = getDb()
    .prepare("SELECT * FROM grades ORDER BY sort_order ASC")
    .all() as Array<{
    code: GradeCode;
    name: string;
    description: string;
    default_days: number;
    won_days: number | null;
    color: string;
    sort_order: number;
  }>;
  return rows.map((row) => ({
    code: row.code,
    name: row.name,
    description: row.description,
    defaultDays: row.default_days,
    wonDays: row.won_days,
    color: row.color,
    sortOrder: row.sort_order,
  }));
}

export function getReminders(): ReminderRules {
  const row = getDb()
    .prepare("SELECT * FROM reminder_rules WHERE id = 1")
    .get() as {
    first_reply_hours: number;
    approaching_hours: number;
    second_followup_days: number;
    won_contact_days: number;
    public_sea_counts_overdue: number;
    unknown_owner_default: string;
  };
  return {
    firstReplyHours: row.first_reply_hours,
    approachingHours: row.approaching_hours,
    secondFollowupDays: row.second_followup_days,
    wonContactDays: row.won_contact_days,
    publicSeaCountsOverdue: Boolean(row.public_sea_counts_overdue),
    unknownOwnerDefault: row.unknown_owner_default,
  };
}

export function getDictionaries(includeInactive = true): DictItem[] {
  const sql = includeInactive
    ? "SELECT * FROM dict_items ORDER BY category, sort_order, id"
    : "SELECT * FROM dict_items WHERE active = 1 ORDER BY category, sort_order, id";
  const rows = getDb().prepare(sql).all() as Array<{
    id: number;
    category: DictCategory;
    value: string;
    label: string;
    sort_order: number;
    active: number;
  }>;
  return rows.map((row) => ({
    id: row.id,
    category: row.category,
    value: row.value,
    label: row.label,
    sortOrder: row.sort_order,
    active: Boolean(row.active),
  }));
}

export function getCustomFields(includeInactive = true): CustomField[] {
  const sql = includeInactive
    ? "SELECT * FROM custom_fields ORDER BY sort_order, id"
    : "SELECT * FROM custom_fields WHERE active = 1 ORDER BY sort_order, id";
  const rows = getDb().prepare(sql).all() as Array<{
    id: number;
    key: string;
    label: string;
    field_type: CustomField["fieldType"];
    options_json: string | null;
    required: number;
    show_in_list: number;
    active: number;
    sort_order: number;
  }>;
  return rows.map((row) => ({
    id: row.id,
    key: row.key,
    label: row.label,
    fieldType: row.field_type,
    options: parseJson<string[]>(row.options_json, []),
    required: Boolean(row.required),
    showInList: Boolean(row.show_in_list),
    active: Boolean(row.active),
    sortOrder: row.sort_order,
  }));
}

function customValuesFor(customerId: number) {
  const fields = getCustomFields(true);
  const rows = getDb()
    .prepare(
      "SELECT field_id, value_json FROM customer_custom_values WHERE customer_id = ?",
    )
    .all(customerId) as Array<{ field_id: number; value_json: string | null }>;
  const byId = new Map(rows.map((row) => [row.field_id, row.value_json]));
  const values: Record<string, unknown> = {};
  for (const field of fields) {
    values[field.key] = parseJson(byId.get(field.id) ?? null, null);
  }
  return values;
}

function mapCustomer(row: CustomerRow): CustomerRecord {
  return {
    id: row.id,
    orgName: row.org_name,
    contactName: row.contact_name,
    title: row.title,
    country: row.country,
    timezone: row.timezone,
    email: row.email,
    phone: row.phone,
    customerType: row.customer_type,
    grade: row.grade,
    source: row.source,
    products: parseJson<string[]>(row.products_json, []),
    owner: row.owner,
    stage: row.stage,
    inquiryAt: row.inquiry_at,
    firstReplyAt: row.first_reply_at,
    lastContactAt: row.last_contact_at,
    nextFollowupAt: row.next_followup_at,
    nextFollowupManual: Boolean(row.next_followup_manual),
    nextAction: row.next_action,
    amount: row.amount,
    currency: row.currency,
    repurchaseStatus: row.repurchase_status,
    repurchaseCount: row.repurchase_count,
    lastRepurchaseAt: row.last_repurchase_at,
    marketingConsent: row.marketing_consent,
    notes: row.notes,
    aFrequencyDays: row.a_frequency_days,
    aFocus: row.a_focus,
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customValues: customValuesFor(row.id),
  };
}

export function listFollowups(customerId?: number): Followup[] {
  const rows = (
    customerId
      ? getDb()
          .prepare(
            "SELECT * FROM followups WHERE customer_id = ? ORDER BY happened_at DESC, id DESC",
          )
          .all(customerId)
      : getDb()
          .prepare("SELECT * FROM followups ORDER BY happened_at DESC, id DESC")
          .all()
  ) as Array<{
    id: number;
    customer_id: number;
    happened_at: string;
    method: string;
    direction: "outbound" | "inbound";
    summary: string;
    next_action: string;
    created_by: string;
    created_at: string;
  }>;
  return rows.map((row) => ({
    id: row.id,
    customerId: row.customer_id,
    happenedAt: row.happened_at,
    method: row.method,
    direction: row.direction,
    summary: row.summary,
    nextAction: row.next_action,
    createdBy: row.created_by,
    createdAt: row.created_at,
  }));
}

function followupsByCustomer() {
  const map = new Map<number, Followup[]>();
  for (const item of listFollowups()) {
    const list = map.get(item.customerId) ?? [];
    list.push(item);
    map.set(item.customerId, list);
  }
  return map;
}

export function ensureReady() {
  getDb();
  const count = (
    getDb().prepare("SELECT COUNT(*) AS n FROM customers").get() as { n: number }
  ).n;
  if (count === 0 && getMeta("sample_cleared") !== "1") {
    seedSampleData();
    setMeta("sample_seeded", "1");
  }
}

export function listCustomers(): CustomerComputed[] {
  ensureReady();
  const grades = getGrades();
  const reminders = getReminders();
  const grouped = followupsByCustomer();
  const rows = getDb()
    .prepare("SELECT * FROM customers ORDER BY updated_at DESC")
    .all() as CustomerRow[];
  return rows.map((row) =>
    computeCustomer(mapCustomer(row), grouped.get(row.id) ?? [], grades, reminders),
  );
}

export function getCustomer(id: number): CustomerComputed | null {
  ensureReady();
  const row = getDb()
    .prepare("SELECT * FROM customers WHERE id = ?")
    .get(id) as CustomerRow | undefined;
  if (!row) return null;
  return computeCustomer(
    mapCustomer(row),
    listFollowups(id),
    getGrades(),
    getReminders(),
  );
}

function saveCustomValues(customerId: number, values: Record<string, unknown> | undefined) {
  if (!values) return;
  const fields = getCustomFields(true);
  const upsert = getDb().prepare(`
    INSERT INTO customer_custom_values (customer_id, field_id, value_json)
    VALUES (?, ?, ?)
    ON CONFLICT(customer_id, field_id) DO UPDATE SET value_json = excluded.value_json
  `);
  for (const field of fields) {
    if (!(field.key in values)) continue;
    upsert.run(customerId, field.id, JSON.stringify(values[field.key] ?? null));
  }
}

function normalizeInput(input: CustomerInput, existing?: CustomerRecord): CustomerInput {
  const reminders = getReminders();
  const next: CustomerInput = { ...input };
  if (next.owner !== undefined || !existing) {
    next.owner = resolveOwner(next.owner ?? existing?.owner, reminders);
  }
  if (next.grade && next.grade !== "A") {
    next.aFrequencyDays = null;
    if (next.aFocus === undefined) next.aFocus = existing?.aFocus ?? "";
  }
  return next;
}

export function createCustomer(input: CustomerInput) {
  ensureReady();
  const data = normalizeInput(input);
  if (!data.orgName?.trim()) {
    throw new Error("客户/机构名称不能为空");
  }
  const now = nowIso();
  const grades = getGrades();
  const draft: CustomerRecord = {
    id: 0,
    orgName: data.orgName.trim(),
    contactName: data.contactName ?? "",
    title: data.title ?? "",
    country: data.country ?? "",
    timezone: data.timezone ?? "",
    email: data.email ?? "",
    phone: data.phone ?? "",
    customerType: data.customerType ?? "",
    grade: (data.grade as GradeCode) || "C",
    source: data.source ?? "",
    products: data.products ?? [],
    owner: data.owner ?? "",
    stage: data.stage || "新询盘待首复",
    inquiryAt: data.inquiryAt ?? now,
    firstReplyAt: data.firstReplyAt ?? null,
    lastContactAt: data.lastContactAt ?? null,
    nextFollowupAt: data.nextFollowupAt ?? null,
    nextFollowupManual: Boolean(data.nextFollowupManual),
    nextAction: data.nextAction ?? "",
    amount: data.amount ?? null,
    currency: data.currency || "USD",
    repurchaseStatus: data.repurchaseStatus || "首单未成交",
    repurchaseCount: data.repurchaseCount ?? 0,
    lastRepurchaseAt: data.lastRepurchaseAt ?? null,
    marketingConsent: data.marketingConsent || "仅限业务跟进",
    notes: data.notes ?? "",
    aFrequencyDays: data.grade === "A" ? data.aFrequencyDays ?? null : null,
    aFocus: data.grade === "A" ? data.aFocus ?? "" : "",
    isSample: Boolean(data.isSample),
    createdAt: now,
    updatedAt: now,
    customValues: data.customValues ?? {},
  };
  if (!draft.nextFollowupManual) {
    draft.nextFollowupAt = computeNextFollowup(draft, grades);
  }
  const result = getDb()
    .prepare(
      `INSERT INTO customers (
        org_name, contact_name, title, country, timezone, email, phone, customer_type,
        grade, source, products_json, owner, stage, inquiry_at, first_reply_at, last_contact_at,
        next_followup_at, next_followup_manual, next_action, amount, currency, repurchase_status,
        repurchase_count, last_repurchase_at, marketing_consent, notes, a_frequency_days, a_focus,
        is_sample, created_at, updated_at
      ) VALUES (
        @orgName, @contactName, @title, @country, @timezone, @email, @phone, @customerType,
        @grade, @source, @productsJson, @owner, @stage, @inquiryAt, @firstReplyAt, @lastContactAt,
        @nextFollowupAt, @nextFollowupManual, @nextAction, @amount, @currency, @repurchaseStatus,
        @repurchaseCount, @lastRepurchaseAt, @marketingConsent, @notes, @aFrequencyDays, @aFocus,
        @isSample, @createdAt, @updatedAt
      )`,
    )
    .run({
      ...draft,
      productsJson: JSON.stringify(draft.products),
      nextFollowupManual: draft.nextFollowupManual ? 1 : 0,
      isSample: draft.isSample ? 1 : 0,
    });
  const id = Number(result.lastInsertRowid);
  saveCustomValues(id, data.customValues);
  return getCustomer(id);
}

export function updateCustomer(id: number, input: CustomerInput) {
  const existing = getCustomer(id);
  if (!existing) return null;
  const data = normalizeInput(input, existing);
  const merged: CustomerRecord = {
    ...existing,
    ...data,
    id,
    products: data.products ?? existing.products,
    grade: (data.grade as GradeCode) || existing.grade,
    customValues: { ...existing.customValues, ...(data.customValues ?? {}) },
    updatedAt: nowIso(),
  };
  if (merged.grade !== "A") {
    merged.aFrequencyDays = null;
  }
  if (data.nextFollowupManual === true && data.nextFollowupAt) {
    merged.nextFollowupManual = true;
    merged.nextFollowupAt = data.nextFollowupAt;
  } else if (data.nextFollowupManual === false || !merged.nextFollowupManual) {
    merged.nextFollowupManual = Boolean(data.nextFollowupManual ?? merged.nextFollowupManual);
    if (!merged.nextFollowupManual) {
      merged.nextFollowupAt = computeNextFollowup(merged, getGrades());
    }
  }
  getDb()
    .prepare(
      `UPDATE customers SET
        org_name=@orgName, contact_name=@contactName, title=@title, country=@country,
        timezone=@timezone, email=@email, phone=@phone, customer_type=@customerType,
        grade=@grade, source=@source, products_json=@productsJson, owner=@owner, stage=@stage,
        inquiry_at=@inquiryAt, first_reply_at=@firstReplyAt, last_contact_at=@lastContactAt,
        next_followup_at=@nextFollowupAt, next_followup_manual=@nextFollowupManual,
        next_action=@nextAction, amount=@amount, currency=@currency,
        repurchase_status=@repurchaseStatus, repurchase_count=@repurchaseCount,
        last_repurchase_at=@lastRepurchaseAt, marketing_consent=@marketingConsent,
        notes=@notes, a_frequency_days=@aFrequencyDays, a_focus=@aFocus, updated_at=@updatedAt
      WHERE id=@id`,
    )
    .run({
      ...merged,
      productsJson: JSON.stringify(merged.products),
      nextFollowupManual: merged.nextFollowupManual ? 1 : 0,
    });
  saveCustomValues(id, data.customValues);
  return getCustomer(id);
}

export function deleteCustomer(id: number) {
  const result = getDb().prepare("DELETE FROM customers WHERE id = ?").run(id);
  return result.changes > 0;
}

export function addFollowup(
  customerId: number,
  input: {
    happenedAt?: string;
    method?: string;
    direction?: "outbound" | "inbound";
    summary?: string;
    nextAction?: string;
    createdBy?: string;
  },
) {
  const customer = getCustomer(customerId);
  if (!customer) return null;
  const happenedAt = input.happenedAt || nowIso();
  const direction = input.direction === "inbound" ? "inbound" : "outbound";
  getDb()
    .prepare(
      `INSERT INTO followups (customer_id, happened_at, method, direction, summary, next_action, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      customerId,
      happenedAt,
      input.method || "邮件",
      direction,
      input.summary || "",
      input.nextAction || "",
      input.createdBy || "",
      nowIso(),
    );

  const lastContactAt =
    !customer.lastContactAt ||
    new Date(happenedAt).getTime() >= new Date(customer.lastContactAt).getTime()
      ? happenedAt
      : customer.lastContactAt;
  const firstReplyAt =
    customer.firstReplyAt || (direction === "outbound" ? happenedAt : customer.firstReplyAt);
  const nextAction = input.nextAction || customer.nextAction;
  const nextFollowupManual = false;
  const draft = {
    ...customer,
    lastContactAt,
    firstReplyAt,
    nextAction,
    nextFollowupManual,
  };
  const nextFollowupAt = computeNextFollowup(draft, getGrades());
  getDb()
    .prepare(
      `UPDATE customers SET last_contact_at=?, first_reply_at=?, next_action=?, next_followup_at=?, next_followup_manual=0, updated_at=? WHERE id=?`,
    )
    .run(lastContactAt, firstReplyAt, nextAction, nextFollowupAt, nowIso(), customerId);
  return getCustomer(customerId);
}

export function deleteFollowup(id: number) {
  const row = getDb()
    .prepare("SELECT customer_id FROM followups WHERE id = ?")
    .get(id) as { customer_id: number } | undefined;
  if (!row) return null;
  getDb().prepare("DELETE FROM followups WHERE id = ?").run(id);
  return getCustomer(row.customer_id);
}

export function getAlerts(): AlertSummary {
  const customers = listCustomers();
  return {
    pending48: customers.filter(
      (item) => item.reply48Status === "pending" || item.reply48Status === "approaching",
    ).length,
    overdue48: customers.filter((item) => item.reply48Status === "overdue").length,
    overdueFollowup: customers.filter((item) => item.overdue).length,
    aClassTodo: customers.filter((item) => item.aClassTodo).length,
    secondFollowup: customers.filter((item) => item.needsSecondFollowup).length,
    wonMaintenance: customers.filter((item) => item.wonMaintenanceDue).length,
  };
}

export function getSettings(): SettingsPayload {
  ensureReady();
  const sampleCount = (
    getDb()
      .prepare("SELECT COUNT(*) AS n FROM customers WHERE is_sample = 1")
      .get() as { n: number }
  ).n;
  const customerCount = (
    getDb().prepare("SELECT COUNT(*) AS n FROM customers").get() as { n: number }
  ).n;
  return {
    grades: getGrades(),
    reminders: getReminders(),
    dictionaries: getDictionaries(true),
    customFields: getCustomFields(true),
    sampleCount,
    customerCount,
  };
}

export function updateGrades(grades: GradeRule[]) {
  const stmt = getDb().prepare(`
    UPDATE grades SET name=?, description=?, default_days=?, won_days=?, color=? WHERE code=?
  `);
  const tx = getDb().transaction(() => {
    for (const grade of grades) {
      stmt.run(
        grade.name,
        grade.description,
        grade.defaultDays,
        grade.wonDays,
        grade.color,
        grade.code,
      );
    }
  });
  tx();
  return getGrades();
}

export function updateReminders(reminders: ReminderRules) {
  getDb()
    .prepare(
      `UPDATE reminder_rules SET
        first_reply_hours=?, approaching_hours=?, second_followup_days=?,
        won_contact_days=?, public_sea_counts_overdue=?, unknown_owner_default=?
      WHERE id=1`,
    )
    .run(
      reminders.firstReplyHours,
      reminders.approachingHours,
      reminders.secondFollowupDays,
      reminders.wonContactDays,
      reminders.publicSeaCountsOverdue ? 1 : 0,
      reminders.unknownOwnerDefault,
    );
  return getReminders();
}

export function upsertDictItem(input: {
  id?: number;
  category: DictCategory;
  value: string;
  label?: string;
  active?: boolean;
  sortOrder?: number;
}) {
  const value = input.value.trim();
  if (!value) throw new Error("选项不能为空");
  if (input.id) {
    getDb()
      .prepare(
        "UPDATE dict_items SET value=?, label=?, active=?, sort_order=? WHERE id=?",
      )
      .run(
        value,
        input.label?.trim() || value,
        input.active === false ? 0 : 1,
        input.sortOrder ?? 0,
        input.id,
      );
  } else {
    const max = getDb()
      .prepare(
        "SELECT COALESCE(MAX(sort_order), 0) AS n FROM dict_items WHERE category=?",
      )
      .get(input.category) as { n: number };
    getDb()
      .prepare(
        "INSERT INTO dict_items (category, value, label, sort_order, active) VALUES (?, ?, ?, ?, 1)",
      )
      .run(input.category, value, input.label?.trim() || value, max.n + 1);
  }
  return getDictionaries(true);
}

export function saveCustomField(input: {
  id?: number;
  key?: string;
  label: string;
  fieldType: CustomField["fieldType"];
  options?: string[];
  required?: boolean;
  showInList?: boolean;
  active?: boolean;
}) {
  const label = input.label.trim();
  if (!label) throw new Error("字段名称不能为空");
  if (input.id) {
    getDb()
      .prepare(
        `UPDATE custom_fields SET label=?, field_type=?, options_json=?, required=?, show_in_list=?, active=? WHERE id=?`,
      )
      .run(
        label,
        input.fieldType,
        JSON.stringify(input.options ?? []),
        input.required ? 1 : 0,
        input.showInList === false ? 0 : 1,
        input.active === false ? 0 : 1,
        input.id,
      );
  } else {
    const key =
      input.key?.trim() ||
      `field_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const max = getDb()
      .prepare("SELECT COALESCE(MAX(sort_order), 0) AS n FROM custom_fields")
      .get() as { n: number };
    getDb()
      .prepare(
        `INSERT INTO custom_fields (key, label, field_type, options_json, required, show_in_list, active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
      )
      .run(
        key,
        label,
        input.fieldType,
        JSON.stringify(input.options ?? []),
        input.required ? 1 : 0,
        input.showInList === false ? 0 : 1,
        max.n + 1,
      );
  }
  return getCustomFields(true);
}

export function clearSampleData() {
  const db = getDb();
  const ids = db
    .prepare("SELECT id FROM customers WHERE is_sample = 1")
    .all() as Array<{ id: number }>;
  const tx = db.transaction(() => {
    for (const row of ids) {
      db.prepare("DELETE FROM customers WHERE id = ?").run(row.id);
    }
    setMeta("sample_cleared", "1");
  });
  tx();
  return { removed: ids.length };
}

export function restoreSampleData() {
  clearSampleData();
  setMeta("sample_cleared", "0");
  seedSampleData();
  return { restored: true };
}

export function exportPayload() {
  ensureReady();
  return {
    exportedAt: nowIso(),
    customers: listCustomers(),
    followups: listFollowups(),
    settings: getSettings(),
  };
}

export function importCustomers(
  rows: Array<CustomerInput & { followups?: Array<Partial<Followup>> }>,
) {
  let created = 0;
  for (const row of rows) {
    const customer = createCustomer({ ...row, isSample: Boolean(row.isSample) });
    if (!customer) continue;
    created += 1;
    for (const followup of row.followups ?? []) {
      addFollowup(customer.id, followup);
    }
  }
  return { created };
}
