"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { GradeBadge, StatusPills } from "@/components/Badges";
import { FollowupModal } from "@/components/FollowupModal";
import { api } from "@/lib/client";
import { formatDateTime } from "@/lib/rules";
import type { CustomerComputed, DictItem, SettingsPayload } from "@/lib/types";

const QUICK = [
  { key: "", label: "全部客户" },
  { key: "pending48", label: "48 小时内待回复" },
  { key: "overdue48", label: "已超 48h" },
  { key: "overdue", label: "逾期跟进" },
  { key: "a", label: "A 类客户" },
  { key: "aTodo", label: "A 类重点待办" },
  { key: "repurchase", label: "复购客户" },
];

function CustomersPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [customers, setCustomers] = useState<CustomerComputed[]>([]);
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [followup, setFollowup] = useState<CustomerComputed | null>(null);
  const [filters, setFilters] = useState({
    q: searchParams.get("q") || "",
    grade: searchParams.get("grade") || "",
    country: searchParams.get("country") || "",
    source: searchParams.get("source") || "",
    stage: searchParams.get("stage") || "",
    owner: searchParams.get("owner") || "",
    type: searchParams.get("type") || "",
    consent: searchParams.get("consent") || "",
    quick: searchParams.get("quick") || "",
    sort: searchParams.get("sort") || "updatedAt",
    order: searchParams.get("order") || "desc",
  });

  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    return params.toString();
  }, [filters]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [list, conf] = await Promise.all([
        api<{ customers: CustomerComputed[] }>(`/api/customers?${query}`),
        api<SettingsPayload>("/api/settings"),
      ]);
      setCustomers(list.customers);
      setSettings(conf);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    setFilters({
      q: searchParams.get("q") || "",
      grade: searchParams.get("grade") || "",
      country: searchParams.get("country") || "",
      source: searchParams.get("source") || "",
      stage: searchParams.get("stage") || "",
      owner: searchParams.get("owner") || "",
      type: searchParams.get("type") || "",
      consent: searchParams.get("consent") || "",
      quick: searchParams.get("quick") || "",
      sort: searchParams.get("sort") || "updatedAt",
      order: searchParams.get("order") || "desc",
    });
  }, [searchParams]);

  function updateFilters(patch: Partial<typeof filters>) {
    const nextFilters = { ...filters, ...patch };
    setFilters(nextFilters);
    const next = new URLSearchParams();
    Object.entries(nextFilters).forEach(([key, value]) => {
      if (value) next.set(key, value);
    });
    router.replace(next.toString() ? `/?${next.toString()}` : "/");
  }

  const dict = (category: string) =>
    (settings?.dictionaries || []).filter((item) => item.category === category && item.active);

  async function onImport(file: File) {
    const text = await file.text();
    if (file.name.endsWith(".json")) {
      const json = JSON.parse(text);
      await api("/api/customers", {
        method: "PUT",
        body: JSON.stringify({ customers: json.customers || json }),
      });
    } else {
      await fetch("/api/customers", {
        method: "PUT",
        headers: { "Content-Type": "text/csv" },
        body: text,
      });
    }
    await load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold">客户列表</h1>
          <p className="mt-1 text-sm text-[#5d6b73]">
            支持分层筛选、48 小时首复提醒、逾期跟进与 A 类专属沟通频率。示例数据均带「示例数据」标记。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-ghost text-sm" href="/api/export?format=csv">
            导出 CSV
          </a>
          <a className="btn btn-ghost text-sm" href="/api/export?format=json">
            导出 JSON
          </a>
          <label className="btn btn-ghost text-sm cursor-pointer">
            导入 CSV/JSON
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onImport(file).catch((err) => setError(err.message));
              }}
            />
          </label>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK.map((item) => (
          <button
            key={item.key}
            className={`rounded-full px-3 py-1.5 text-sm ${
              filters.quick === item.key ? "bg-[#0f4c5c] text-white" : "bg-white border border-[#e4ddd0]"
            }`}
            onClick={() => updateFilters({ quick: item.key })}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="card grid gap-3 p-4 md:grid-cols-4">
        <label className="field md:col-span-2">
          <span>搜索</span>
          <input
            value={filters.q}
            placeholder="客户名、联系人、邮箱、国家、沟通重点"
            onChange={(event) => updateFilters({ q: event.target.value })}
          />
        </label>
        <FilterSelect
          label="客户等级"
          value={filters.grade}
          onChange={(grade) => updateFilters({ grade })}
          options={["A", "B", "C", "D", "E"]}
        />
        <FilterSelect
          label="负责人"
          value={filters.owner}
          onChange={(owner) => updateFilters({ owner })}
          options={dict("owner").map((item) => item.value)}
        />
        <FilterSelect
          label="国家/地区"
          value={filters.country}
          onChange={(country) => updateFilters({ country })}
          options={dict("country").map((item) => item.value)}
        />
        <FilterSelect
          label="新询盘来源"
          value={filters.source}
          onChange={(source) => updateFilters({ source })}
          options={dict("source").map((item) => item.value)}
        />
        <FilterSelect
          label="当前阶段"
          value={filters.stage}
          onChange={(stage) => updateFilters({ stage })}
          options={dict("stage").map((item) => item.value)}
        />
        <FilterSelect
          label="客户类型"
          value={filters.type}
          onChange={(type) => updateFilters({ type })}
          options={dict("type").map((item) => item.value)}
        />
        <FilterSelect
          label="营销许可"
          value={filters.consent}
          onChange={(consent) => updateFilters({ consent })}
          options={dict("consent").map((item) => item.value)}
        />
        <label className="field">
          <span>排序</span>
          <select
            value={`${filters.sort}:${filters.order}`}
            onChange={(event) => {
              const [sort, order] = event.target.value.split(":");
              updateFilters({ sort, order });
            }}
          >
            <option value="updatedAt:desc">最近更新</option>
            <option value="nextFollowupAt:asc">下次跟进时间</option>
            <option value="inquiryAt:desc">询盘到达时间</option>
            <option value="grade:asc">客户等级</option>
            <option value="amount:desc">预计金额</option>
            <option value="orgName:asc">客户名称</option>
          </select>
        </label>
      </div>

      {error ? <div className="text-sm text-[#b42318]">{error}</div> : null}
      {loading ? <div className="text-sm text-[#5d6b73]">正在加载客户…</div> : null}

      <div className="hidden md:block card table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>客户</th>
              <th>等级 / 类型</th>
              <th>负责人 / 阶段</th>
              <th>提醒</th>
              <th>下次跟进</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((customer) => (
              <tr key={customer.id} className={customer.grade === "A" ? "bg-[#fff7ed]/60" : ""}>
                <td>
                  <Link href={`/customers/${customer.id}`} className="font-semibold hover:underline">
                    {customer.orgName}
                  </Link>
                  <div className="text-xs text-[#5d6b73]">
                    {customer.contactName} · {customer.country} · {customer.source}
                  </div>
                  {customer.grade === "A" ? (
                    <div className="mt-1 text-xs text-[#c2410c]">
                      专属频率 {customer.aFrequencyDays || customer.frequencyDays} 天
                      {customer.aFocus ? ` · ${customer.aFocus}` : ""}
                    </div>
                  ) : null}
                  {(settings?.customFields || [])
                    .filter((field) => field.active && field.showInList)
                    .map((field) => (
                      <div key={field.id} className="text-xs text-[#5d6b73]">
                        {field.label}：{formatCustom(customer.customValues[field.key])}
                      </div>
                    ))}
                </td>
                <td>
                  <GradeBadge grade={customer.grade} grades={settings?.grades} />
                  <div className="mt-1 text-sm">{customer.customerType}</div>
                </td>
                <td>
                  <div>{customer.owner}</div>
                  <div className="text-xs text-[#5d6b73]">{customer.stage}</div>
                </td>
                <td>
                  <StatusPills customer={customer} />
                </td>
                <td>
                  <div>{formatDateTime(customer.nextFollowupAt)}</div>
                  <div className="text-xs text-[#5d6b73]">{customer.nextAction || "—"}</div>
                </td>
                <td>
                  <div className="flex flex-col gap-2">
                    <Link href={`/customers/${customer.id}`} className="btn btn-ghost text-xs">
                      详情
                    </Link>
                    <button className="btn btn-primary text-xs" onClick={() => setFollowup(customer)}>
                      记录跟进
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {customers.map((customer) => (
          <div key={customer.id} className={`card p-4 ${customer.grade === "A" ? "border-[#fdba74]" : ""}`}>
            <div className="flex items-start justify-between gap-2">
              <Link href={`/customers/${customer.id}`} className="font-semibold">
                {customer.orgName}
              </Link>
              <GradeBadge grade={customer.grade} grades={settings?.grades} />
            </div>
            <div className="mt-1 text-sm text-[#5d6b73]">
              {customer.country} · {customer.owner} · {customer.stage}
            </div>
            {customer.grade === "A" ? (
              <div className="mt-2 text-sm text-[#c2410c]">
                {customer.aFrequencyDays || customer.frequencyDays} 天 · {customer.aFocus || "未填写沟通重点"}
              </div>
            ) : null}
            <div className="mt-2">
              <StatusPills customer={customer} />
            </div>
            <div className="mt-2 text-xs text-[#5d6b73]">
              下次跟进：{formatDateTime(customer.nextFollowupAt)}
              <div>{customer.nextAction || "暂无下一步动作"}</div>
            </div>
            <div className="mt-3 flex gap-2">
              <Link href={`/customers/${customer.id}`} className="btn btn-ghost text-sm flex-1">
                详情
              </Link>
              <button className="btn btn-primary text-sm flex-1" onClick={() => setFollowup(customer)}>
                记录跟进
              </button>
            </div>
          </div>
        ))}
      </div>

      {!loading && customers.length === 0 ? (
        <div className="card p-8 text-center text-[#5d6b73]">当前筛选下没有客户。</div>
      ) : null}

      {followup ? (
        <FollowupModal
          customer={followup}
          methods={dict("followup_method") as DictItem[]}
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

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">全部</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}

function formatCustom(value: unknown) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.join("、");
  if (typeof value === "boolean") return value ? "是" : "否";
  return String(value);
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<div>正在加载客户列表…</div>}>
      <CustomersPageInner />
    </Suspense>
  );
}
