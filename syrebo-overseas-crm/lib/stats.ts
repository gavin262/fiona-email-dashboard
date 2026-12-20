import { STAGE_ORDER } from "./defaults";
import { listCustomers } from "./store";

function reachedIndex(stage: string) {
  const index = STAGE_ORDER.indexOf(stage);
  if (stage === "暂缓/流失") return -1;
  return index;
}

export function buildStats() {
  const customers = listCustomers();
  const active = customers.filter((item) => item.grade !== "E");

  const gradeDist = ["A", "B", "C", "D", "E"].map((grade) => ({
    grade,
    count: customers.filter((item) => item.grade === grade).length,
  }));

  const funnel = STAGE_ORDER.filter((stage) => stage !== "暂缓/流失").map(
    (stage, index) => {
      const reached = customers.filter((item) => reachedIndex(item.stage) >= index).length;
      const previous =
        index === 0
          ? customers.length
          : customers.filter((item) => reachedIndex(item.stage) >= index - 1).length;
      return {
        stage,
        reached,
        current: customers.filter((item) => item.stage === stage).length,
        conversion: previous ? Math.round((reached / previous) * 1000) / 10 : 0,
      };
    },
  );

  const replied = customers.filter((item) => item.inquiryAt && item.firstReplyAt);
  const timely = replied.filter((item) => {
    const hours =
      (new Date(item.firstReplyAt as string).getTime() -
        new Date(item.inquiryAt as string).getTime()) /
      3600_000;
    return hours <= 48;
  });
  const closedWindow = customers.filter((item) => {
    if (!item.inquiryAt) return false;
    if (item.firstReplyAt) return true;
    return Date.now() - new Date(item.inquiryAt).getTime() >= 48 * 3600_000;
  });

  const overdueRate = active.length
    ? Math.round((active.filter((item) => item.overdue).length / active.length) * 1000) / 10
    : 0;
  const firstReplyRate = closedWindow.length
    ? Math.round((timely.length / closedWindow.length) * 1000) / 10
    : 0;

  const groupBy = (key: (item: (typeof customers)[number]) => string) => {
    const map = new Map<string, { name: string; leads: number; won: number }>();
    for (const item of customers) {
      const name = key(item) || "未填写";
      const row = map.get(name) ?? { name, leads: 0, won: 0 };
      row.leads += 1;
      if (item.stage === "已成交" || item.stage === "持续维护") row.won += 1;
      map.set(name, row);
    }
    return [...map.values()].sort((a, b) => b.leads - a.leads);
  };

  const amounts: Record<string, { currency: string; total: number; count: number }> = {};
  for (const item of customers) {
    if (item.amount == null) continue;
    const currency = item.currency || "USD";
    const row = amounts[currency] ?? { currency, total: 0, count: 0 };
    row.total += item.amount;
    row.count += 1;
    amounts[currency] = row;
  }

  const repurchase = {
    none: customers.filter((item) => item.repurchaseStatus === "首单未成交").length,
    first: customers.filter((item) => item.repurchaseStatus === "已首单").length,
    talking: customers.filter((item) => item.repurchaseStatus === "复购洽谈中").length,
    done: customers.filter((item) => item.repurchaseStatus === "已复购").length,
    times: customers.reduce((sum, item) => sum + (item.repurchaseCount || 0), 0),
  };

  return {
    total: customers.length,
    active: active.length,
    gradeDist,
    funnel,
    firstReplyRate,
    overdueRate,
    timelyCount: timely.length,
    closedWindow: closedWindow.length,
    bySource: groupBy((item) => item.source),
    byCountry: groupBy((item) => item.country),
    byOwner: groupBy((item) => item.owner),
    byType: groupBy((item) => item.customerType),
    amounts: Object.values(amounts),
    repurchase,
  };
}
