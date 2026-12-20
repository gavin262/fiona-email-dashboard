"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  ClipboardList,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react";
import type { AlertSummary } from "@/lib/types";

const NAV = [
  { href: "/", label: "客户列表", icon: Users },
  { href: "/board", label: "待办看板", icon: LayoutDashboard },
  { href: "/stats", label: "转化统计", icon: BarChart3 },
  { href: "/settings", label: "规则与字段", icon: Settings },
];

const EMPTY: AlertSummary = {
  pending48: 0,
  overdue48: 0,
  overdueFollowup: 0,
  aClassTodo: 0,
  secondFollowup: 0,
  wonMaintenance: 0,
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [alerts, setAlerts] = useState<AlertSummary>(EMPTY);
  const [viewer, setViewer] = useState("内部团队");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [alertRes, identityRes] = await Promise.all([
          fetch("/api/alerts"),
          fetch("/api/identity"),
        ]);
        if (!cancelled && alertRes.ok) setAlerts(await alertRes.json());
        if (!cancelled && identityRes.ok) {
          const data = await identityRes.json();
          setViewer(data.name || "内部团队");
        }
      } catch {
        /* keep last known values */
      }
    }
    load();
    const timer = setInterval(load, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pathname]);

  const chips = [
    { key: "pending48", label: "48h 内待回复", value: alerts.pending48, tone: "warn" },
    { key: "overdue48", label: "已超 48h", value: alerts.overdue48, tone: "danger" },
    { key: "overdue", label: "逾期跟进", value: alerts.overdueFollowup, tone: "danger" },
    { key: "aTodo", label: "A 类重点待办", value: alerts.aClassTodo, tone: "gold" },
  ];

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:flex flex-col bg-[#0f4c5c] text-white px-5 py-6">
        <div className="mb-8">
          <div className="text-xs tracking-[0.2em] text-teal-100/80">SYREBO · 司羿智能</div>
          <div className="mt-2 text-xl font-bold leading-snug">海外客户销售跟进</div>
          <div className="mt-2 text-sm text-teal-50/80">内部团队工作台</div>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                  active ? "bg-white/15 font-medium" : "hover:bg-white/10"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl bg-white/10 p-4 text-sm">
          <div className="text-teal-100/80">当前登录</div>
          <div className="mt-1 font-medium">{viewer}</div>
          <div className="mt-2 text-xs text-teal-50/70">访问由平台团队权限控制</div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 border-b border-[#e4ddd0] bg-[#f4f1ea]/90 backdrop-blur">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-8">
            <div>
              <div className="text-xs text-[#5d6b73] lg:hidden">Syrebo 海外销售跟进</div>
              <div className="font-semibold">全球客户跟进工作台</div>
            </div>
            <Link href="/customers/new" className="btn btn-primary text-sm">
              <ClipboardList size={16} />
              新建客户
            </Link>
          </div>
          <div className="flex gap-2 overflow-x-auto px-4 pb-3 lg:px-8">
            {chips.map((chip) => (
              <button
                key={chip.key}
                className="card min-w-[148px] px-3 py-2 text-left"
                onClick={() => router.push(`/?quick=${chip.key}`)}
              >
                <div className="text-xs text-[#5d6b73]">{chip.label}</div>
                <div
                  className={`text-2xl font-bold ${
                    chip.tone === "danger"
                      ? "text-[#b42318]"
                      : chip.tone === "gold"
                        ? "text-[#c2410c]"
                        : "text-[#b45309]"
                  }`}
                >
                  {chip.value}
                </div>
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 pb-24 lg:px-8 lg:pb-8">{children}</main>

        <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[#e4ddd0] bg-white lg:hidden">
          {NAV.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2 text-[11px] ${
                  active ? "text-[#0f4c5c] font-medium" : "text-[#5d6b73]"
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
