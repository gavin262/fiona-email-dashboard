import { PUBLIC_SEA_OWNERS, WON_STAGES } from "./defaults";
import type {
  CustomerComputed,
  CustomerRecord,
  Followup,
  GradeRule,
  ReminderRules,
  Reply48Status,
} from "./types";

const SHANGHAI = "Asia/Shanghai";

export function nowIso() {
  return new Date().toISOString();
}

export function addHours(iso: string, hours: number) {
  return new Date(new Date(iso).getTime() + hours * 3600_000).toISOString();
}

export function addDays(iso: string, days: number) {
  return new Date(new Date(iso).getTime() + days * 86400_000).toISOString();
}

export function hoursBetween(from: string, to: Date) {
  return (to.getTime() - new Date(from).getTime()) / 3600_000;
}

export function shanghaiDateKey(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: SHANGHAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function calendarDaysBetween(fromIso: string, to: Date) {
  const fromKey = shanghaiDateKey(fromIso);
  const toKey = shanghaiDateKey(to);
  const from = new Date(`${fromKey}T00:00:00+08:00`).getTime();
  const end = new Date(`${toKey}T00:00:00+08:00`).getTime();
  return Math.round((end - from) / 86400_000);
}

export function isPublicSea(owner: string) {
  return PUBLIC_SEA_OWNERS.includes(owner as (typeof PUBLIC_SEA_OWNERS)[number]);
}

export function isWonStage(stage: string) {
  return WON_STAGES.includes(stage);
}

export function resolveOwner(owner: string | undefined, reminders: ReminderRules) {
  const trimmed = (owner || "").trim();
  return trimmed || reminders.unknownOwnerDefault;
}

export function frequencyDays(
  customer: Pick<CustomerRecord, "grade" | "stage" | "aFrequencyDays">,
  grades: GradeRule[],
) {
  const grade = grades.find((item) => item.code === customer.grade);
  if (!grade || customer.grade === "E") return 0;
  if (customer.grade === "A") {
    if (customer.aFrequencyDays && customer.aFrequencyDays > 0) {
      return customer.aFrequencyDays;
    }
    if (isWonStage(customer.stage) && grade.wonDays) return grade.wonDays;
  }
  return grade.defaultDays;
}

export function computeNextFollowup(
  customer: Pick<
    CustomerRecord,
    | "grade"
    | "stage"
    | "aFrequencyDays"
    | "lastContactAt"
    | "inquiryAt"
    | "nextFollowupAt"
    | "nextFollowupManual"
  >,
  grades: GradeRule[],
) {
  if (customer.grade === "E") return null;
  if (customer.nextFollowupManual && customer.nextFollowupAt) {
    return customer.nextFollowupAt;
  }
  const days = frequencyDays(customer, grades);
  const base = customer.lastContactAt || customer.inquiryAt;
  if (!base || days <= 0) return customer.nextFollowupAt;
  return addDays(base, days);
}

function formatHours(hours: number) {
  const abs = Math.abs(hours);
  if (abs < 1) return `${Math.max(1, Math.round(abs * 60))} 分钟`;
  if (abs < 48) return `${abs.toFixed(1)} 小时`;
  return `${(abs / 24).toFixed(1)} 天`;
}

export function computeCustomer(
  customer: CustomerRecord,
  followups: Followup[],
  grades: GradeRule[],
  reminders: ReminderRules,
  now = new Date(),
): CustomerComputed {
  const publicSea = isPublicSea(customer.owner);
  const archived = customer.grade === "E";
  const freq = frequencyDays(customer, grades);
  const nextFollowupAt = computeNextFollowup(customer, grades);
  const sorted = [...followups].sort(
    (a, b) => new Date(b.happenedAt).getTime() - new Date(a.happenedAt).getTime(),
  );
  const last = sorted[0] ?? null;
  const lastDirection = last?.direction ?? null;

  let reply48Status: Reply48Status = "none";
  let reply48Label = "";
  let reply48HoursLeft: number | null = null;

  if (!archived && customer.inquiryAt && !customer.firstReplyAt) {
    const deadline = addHours(customer.inquiryAt, reminders.firstReplyHours);
    reply48HoursLeft = hoursBetween(now.toISOString(), new Date(deadline));
    if (reply48HoursLeft < 0) {
      reply48Status = "overdue";
      reply48Label = `已超 ${reminders.firstReplyHours}h 未回 · 超时 ${formatHours(reply48HoursLeft)}`;
    } else if (reply48HoursLeft <= reminders.approachingHours) {
      reply48Status = "approaching";
      reply48Label = `即将超 ${reminders.firstReplyHours}h · 剩余 ${formatHours(reply48HoursLeft)}`;
    } else {
      reply48Status = "pending";
      reply48Label = `${reminders.firstReplyHours}h 内待回复 · 剩余 ${formatHours(reply48HoursLeft)}`;
    }
  } else if (customer.firstReplyAt) {
    reply48Status = "done";
  }

  const countsPersonalOverdue = !publicSea || reminders.publicSeaCountsOverdue;
  let overdue = false;
  let overdueDays = 0;
  if (
    !archived &&
    countsPersonalOverdue &&
    nextFollowupAt &&
    new Date(nextFollowupAt).getTime() < now.getTime()
  ) {
    overdue = true;
    overdueDays = Math.max(
      1,
      Math.ceil((now.getTime() - new Date(nextFollowupAt).getTime()) / 86400_000),
    );
  }

  let needsSecondFollowup = false;
  if (
    !archived &&
    customer.grade !== "D" &&
    !isWonStage(customer.stage) &&
    customer.firstReplyAt
  ) {
    const lastOutbound = sorted.find((item) => item.direction === "outbound");
    const lastInbound = sorted.find((item) => item.direction === "inbound");
    const outboundAt = lastOutbound?.happenedAt || customer.firstReplyAt;
    const inboundAfter =
      lastInbound &&
      new Date(lastInbound.happenedAt).getTime() >= new Date(outboundAt).getTime();
    if (
      !inboundAfter &&
      calendarDaysBetween(outboundAt, now) >= reminders.secondFollowupDays
    ) {
      needsSecondFollowup = true;
    }
  }

  let wonMaintenanceDue = false;
  if (
    !archived &&
    isWonStage(customer.stage) &&
    customer.lastContactAt &&
    calendarDaysBetween(customer.lastContactAt, now) >= reminders.wonContactDays
  ) {
    wonMaintenanceDue = countsPersonalOverdue;
  }

  const dueSoon =
    !archived &&
    !!nextFollowupAt &&
    !overdue &&
    new Date(nextFollowupAt).getTime() - now.getTime() <= 2 * 86400_000;

  const aClassTodo =
    customer.grade === "A" &&
    !archived &&
    (overdue ||
      dueSoon ||
      reply48Status === "pending" ||
      reply48Status === "approaching" ||
      reply48Status === "overdue" ||
      needsSecondFollowup ||
      wonMaintenanceDue);

  return {
    ...customer,
    nextFollowupAt,
    frequencyDays: freq,
    reply48Status,
    reply48Label,
    reply48HoursLeft,
    overdue,
    overdueDays,
    needsSecondFollowup,
    wonMaintenanceDue,
    aClassTodo,
    dueSoon,
    lastDirection,
    publicSea,
  };
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: SHANGHAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: SHANGHAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function toDatetimeLocal(iso: string | null | undefined) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SHANGHAI,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function fromDatetimeLocal(value: string) {
  if (!value) return null;
  return new Date(`${value}:00+08:00`).toISOString();
}
