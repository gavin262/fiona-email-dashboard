"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "@/lib/client";

type Stats = {
  total: number;
  active: number;
  gradeDist: Array<{ grade: string; count: number }>;
  funnel: Array<{ stage: string; reached: number; current: number; conversion: number }>;
  firstReplyRate: number;
  overdueRate: number;
  bySource: Array<{ name: string; leads: number; won: number }>;
  byCountry: Array<{ name: string; leads: number; won: number }>;
  byOwner: Array<{ name: string; leads: number; won: number }>;
  byType: Array<{ name: string; leads: number; won: number }>;
  amounts: Array<{ currency: string; total: number; count: number }>;
  repurchase: { none: number; first: number; talking: number; done: number; times: number };
};

const COLORS = ["#C2410C", "#B45309", "#1D4ED8", "#6D28D9", "#64748B"];

export default function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api<Stats>("/api/stats").then(setStats);
  }, []);

  if (!stats) return <div>正在加载统计…</div>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">基础转化统计</h1>
        <p className="mt-1 text-sm text-[#5d6b73]">金额按币种分列汇总，避免混币相加。</p>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Kpi label="客户总数" value={String(stats.total)} />
        <Kpi label="在跟客户" value={String(stats.active)} />
        <Kpi label="48h 首复及时率" value={`${stats.firstReplyRate}%`} />
        <Kpi label="逾期率" value={`${stats.overdueRate}%`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">客户等级分布（A–E）</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={stats.gradeDist.map((item) => ({
                    ...item,
                    name: `${item.grade} 类`,
                  }))}
                  dataKey="count"
                  nameKey="name"
                  outerRadius={80}
                  label={({ name, value }) => `${name} ${value}`}
                >
                  {stats.gradeDist.map((item, index) => (
                    <Cell key={item.grade} fill={COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-5 gap-2 text-center text-sm">
            {stats.gradeDist.map((item, index) => (
              <div key={item.grade} className="rounded-xl bg-[#f8f4ec] px-2 py-2">
                <div className="font-semibold" style={{ color: COLORS[index] }}>
                  {item.grade} 类
                </div>
                <div>{item.count}</div>
              </div>
            ))}
          </div>
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">阶段转化漏斗</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={stats.funnel}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="stage" interval={0} angle={-25} textAnchor="end" height={70} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="reached" fill="#0f4c5c" name="到达人数" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-1 text-sm">
            {stats.funnel.map((item) => (
              <div key={item.stage} className="flex justify-between gap-3">
                <span>{item.stage}</span>
                <span>
                  当前 {item.current} · 到达 {item.reached} · 转化 {item.conversion}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <GroupTable title="按来源" rows={stats.bySource} />
        <GroupTable title="按地区" rows={stats.byCountry} />
        <GroupTable title="按负责人" rows={stats.byOwner} />
        <GroupTable title="按客户类型" rows={stats.byType} />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">预计成交金额（按币种）</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {stats.amounts.map((item) => (
            <div key={item.currency} className="rounded-2xl bg-[#f8f4ec] p-4">
              <div className="text-sm text-[#5d6b73]">{item.currency}</div>
              <div className="text-2xl font-bold">
                {item.total.toLocaleString("zh-CN")} {item.currency}
              </div>
              <div className="text-xs text-[#5d6b73]">{item.count} 条有金额记录</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">复购情况</h2>
        <div className="grid gap-3 md:grid-cols-5 text-sm">
          <Kpi label="首单未成交" value={String(stats.repurchase.none)} />
          <Kpi label="已首单" value={String(stats.repurchase.first)} />
          <Kpi label="复购洽谈中" value={String(stats.repurchase.talking)} />
          <Kpi label="已复购" value={String(stats.repurchase.done)} />
          <Kpi label="累计复购次数" value={String(stats.repurchase.times)} />
        </div>
      </section>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-[#5d6b73]">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}

function GroupTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ name: string; leads: number; won: number }>;
}) {
  return (
    <section className="card p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[#5d6b73]">
            <th className="py-2">名称</th>
            <th>线索</th>
            <th>成交</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-t border-[#e4ddd0]">
              <td className="py-2">{row.name}</td>
              <td>{row.leads}</td>
              <td>{row.won}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
