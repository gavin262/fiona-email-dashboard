"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { GradeBadge, StatusPills } from "@/components/Badges";
import { FollowupModal } from "@/components/FollowupModal";
import { api } from "@/lib/client";
import type { CustomerComputed, SettingsPayload } from "@/lib/types";

const URGENCY = [
  {
    key: "pending48",
    title: "48h 新询盘待回复",
    match: (c: CustomerComputed) =>
      c.reply48Status === "pending" || c.reply48Status === "approaching",
  },
  {
    key: "overdue48",
    title: "已超 48h 未回",
    match: (c: CustomerComputed) => c.reply48Status === "overdue",
  },
  {
    key: "overdue",
    title: "已逾期跟进",
    match: (c: CustomerComputed) => c.overdue,
  },
  {
    key: "second",
    title: "3 天未回二次跟进",
    match: (c: CustomerComputed) => c.needsSecondFollowup,
  },
  {
    key: "aTodo",
    title: "A 类重点待办",
    match: (c: CustomerComputed) => c.aClassTodo,
  },
  {
    key: "won",
    title: "老客维护",
    match: (c: CustomerComputed) => c.wonMaintenanceDue,
  },
];

export default function BoardPage() {
  const [mode, setMode] = useState<"urgency" | "stage">("urgency");
  const [owner, setOwner] = useState("");
  const [customers, setCustomers] = useState<CustomerComputed[]>([]);
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [followup, setFollowup] = useState<CustomerComputed | null>(null);

  async function load() {
    const [list, conf] = await Promise.all([
      api<{ customers: CustomerComputed[] }>("/api/customers"),
      api<SettingsPayload>("/api/settings"),
    ]);
    setCustomers(list.customers);
    setSettings(conf);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () => customers.filter((item) => !owner || item.owner === owner),
    [customers, owner],
  );
  const stages = (settings?.dictionaries || []).filter(
    (item) => item.category === "stage" && item.active,
  );
  const owners = (settings?.dictionaries || []).filter(
    (item) => item.category === "owner" && item.active,
  );

  async function changeStage(customer: CustomerComputed, stage: string) {
    await api(`/api/customers/${customer.id}`, {
      method: "PATCH",
      body: JSON.stringify({ stage }),
    });
    await load();
  }

  const columns =
    mode === "urgency"
      ? URGENCY.map((column) => ({
          key: column.key,
          title: column.title,
          items: filtered.filter(column.match),
        }))
      : stages.map((stage) => ({
          key: stage.value,
          title: stage.value,
          items: filtered.filter((item) => item.stage === stage.value),
        }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold">待办看板</h1>
          <p className="mt-1 text-sm text-[#5d6b73]">
            按紧迫度或销售阶段查看，并可快捷改阶段、记跟进。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className={`btn ${mode === "urgency" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setMode("urgency")}
          >
            跟进紧迫度看板
          </button>
          <button
            className={`btn ${mode === "stage" ? "btn-primary" : "btn-ghost"}`}
            onClick={() => setMode("stage")}
          >
            销售阶段看板
          </button>
          <select
            className="rounded-xl border border-[#e4ddd0] bg-white px-3 py-2"
            value={owner}
            onChange={(event) => setOwner(event.target.value)}
          >
            <option value="">全部负责人</option>
            {owners.map((item) => (
              <option key={item.id}>{item.value}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {columns.map((column) => (
          <section key={column.key} className="card min-w-[280px] flex-1 p-3">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">{column.title}</h2>
              <span className="badge bg-[#f1f5f9] text-[#475569]">{column.items.length}</span>
            </div>
            <div className="space-y-3">
              {column.items.map((customer) => (
                <article
                  key={`${column.key}-${customer.id}`}
                  className={`rounded-2xl border p-3 ${
                    customer.grade === "A"
                      ? "border-[#fdba74] bg-[#fff7ed]"
                      : "border-[#e4ddd0] bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/customers/${customer.id}`} className="font-medium">
                      {customer.orgName}
                    </Link>
                    <GradeBadge grade={customer.grade} grades={settings?.grades} />
                  </div>
                  <div className="mt-1 text-xs text-[#5d6b73]">
                    {customer.owner} · {customer.country}
                  </div>
                  {customer.grade === "A" ? (
                    <div className="mt-1 text-xs text-[#c2410c]">
                      {customer.aFrequencyDays || customer.frequencyDays} 天 ·{" "}
                      {customer.aFocus || "未填沟通重点"}
                    </div>
                  ) : null}
                  <div className="mt-2">
                    <StatusPills customer={customer} />
                  </div>
                  <div className="mt-2 text-xs">{customer.nextAction || "暂无下一步动作"}</div>
                  <div className="mt-3 flex flex-col gap-2">
                    <select
                      className="rounded-lg border border-[#e4ddd0] px-2 py-1 text-sm"
                      value={customer.stage}
                      onChange={(event) => changeStage(customer, event.target.value)}
                    >
                      {stages.map((stage) => (
                        <option key={stage.id}>{stage.value}</option>
                      ))}
                    </select>
                    <button
                      className="btn btn-primary text-xs"
                      onClick={() => setFollowup(customer)}
                    >
                      记录跟进
                    </button>
                  </div>
                </article>
              ))}
              {column.items.length === 0 ? (
                <div className="text-sm text-[#5d6b73]">暂无客户</div>
              ) : null}
            </div>
          </section>
        ))}
      </div>

      {followup && settings ? (
        <FollowupModal
          customer={followup}
          methods={settings.dictionaries.filter(
            (item) => item.category === "followup_method" && item.active,
          )}
          onClose={() => setFollowup(null)}
          onSaved={() => {
            setFollowup(null);
            load();
          }}
        />
      ) : null}
    </div>
  );
}
