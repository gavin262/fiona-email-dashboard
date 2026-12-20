import type { CustomerComputed } from "./types";

export type CustomerQuery = {
  q?: string;
  grade?: string;
  country?: string;
  source?: string;
  stage?: string;
  owner?: string;
  type?: string;
  consent?: string;
  quick?: string;
  sort?: string;
  order?: string;
};

export function filterCustomers(customers: CustomerComputed[], query: CustomerQuery) {
  const q = (query.q || "").trim().toLowerCase();
  let rows = customers.filter((item) => {
    if (query.grade && item.grade !== query.grade) return false;
    if (query.country && item.country !== query.country) return false;
    if (query.source && item.source !== query.source) return false;
    if (query.stage && item.stage !== query.stage) return false;
    if (query.owner && item.owner !== query.owner) return false;
    if (query.type && item.customerType !== query.type) return false;
    if (query.consent && item.marketingConsent !== query.consent) return false;
    if (q) {
      const hay = [
        item.orgName,
        item.contactName,
        item.email,
        item.phone,
        item.country,
        item.owner,
        item.nextAction,
        item.aFocus,
        item.notes,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    switch (query.quick) {
      case "pending48":
        return item.reply48Status === "pending" || item.reply48Status === "approaching";
      case "overdue48":
        return item.reply48Status === "overdue";
      case "overdue":
        return item.overdue;
      case "a":
        return item.grade === "A";
      case "aTodo":
        return item.aClassTodo;
      case "repurchase":
        return item.repurchaseStatus === "已复购" || item.repurchaseStatus === "复购洽谈中";
      case "second":
        return item.needsSecondFollowup;
      case "won":
        return item.wonMaintenanceDue;
      default:
        return true;
    }
  });

  const sort = query.sort || "updatedAt";
  const order = query.order === "asc" ? 1 : -1;
  rows = [...rows].sort((a, b) => {
    const av = sortValue(a, sort);
    const bv = sortValue(b, sort);
    if (av < bv) return -1 * order;
    if (av > bv) return 1 * order;
    return 0;
  });
  return rows;
}

function sortValue(item: CustomerComputed, sort: string) {
  switch (sort) {
    case "orgName":
      return item.orgName;
    case "grade":
      return item.grade;
    case "country":
      return item.country;
    case "owner":
      return item.owner;
    case "stage":
      return item.stage;
    case "nextFollowupAt":
      return item.nextFollowupAt || "";
    case "inquiryAt":
      return item.inquiryAt || "";
    case "amount":
      return item.amount ?? -1;
    default:
      return item.updatedAt;
  }
}

export function queryFromUrl(url: string): CustomerQuery {
  const params = new URL(url).searchParams;
  return {
    q: params.get("q") || undefined,
    grade: params.get("grade") || undefined,
    country: params.get("country") || undefined,
    source: params.get("source") || undefined,
    stage: params.get("stage") || undefined,
    owner: params.get("owner") || undefined,
    type: params.get("type") || undefined,
    consent: params.get("consent") || undefined,
    quick: params.get("quick") || undefined,
    sort: params.get("sort") || undefined,
    order: params.get("order") || undefined,
  };
}
