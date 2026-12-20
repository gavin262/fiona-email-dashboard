"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GradeBadge, StatusPills } from "@/components/Badges";
import { CustomerForm } from "@/components/CustomerForm";
import { FollowupModal } from "@/components/FollowupModal";
import { api } from "@/lib/client";
import { formatDateTime } from "@/lib/rules";
import type { CustomerComputed, Followup, SettingsPayload } from "@/lib/types";

export default function CustomerDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerComputed | null>(null);
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [editing, setEditing] = useState(false);
  const [followOpen, setFollowOpen] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [detail, conf] = await Promise.all([
        api<{ customer: CustomerComputed; followups: Followup[] }>(`/api/customers/${params.id}`),
        api<SettingsPayload>("/api/settings"),
      ]);
      setCustomer(detail.customer);
      setFollowups(detail.followups);
      setSettings(conf);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  if (error) return <div className="text-[#b42318]">{error}</div>;
  if (!customer || !settings) return <div>正在加载客户详情…</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link href="/" className="text-sm text-[#5d6b73]">
            ← 返回列表
          </Link>
          <h1 className="mt-2 text-2xl font-bold">{customer.orgName}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <GradeBadge grade={customer.grade} grades={settings.grades} />
            <span className="text-sm text-[#5d6b73]">
              {customer.customerType} · {customer.country} · {customer.owner}
            </span>
          </div>
          <div className="mt-3">
            <StatusPills customer={customer} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => setFollowOpen(true)}>
            新增跟进
          </button>
          <button className="btn btn-ghost" onClick={() => setEditing((value) => !value)}>
            {editing ? "取消编辑" : "编辑资料"}
          </button>
          <button
            className="btn btn-danger"
            onClick={async () => {
              if (!confirm("确认删除该客户及其跟进记录？")) return;
              await api(`/api/customers/${customer.id}`, { method: "DELETE" });
              router.push("/");
            }}
          >
            删除
          </button>
        </div>
      </div>

      {customer.grade === "A" ? (
        <div className="card border-[#fdba74] bg-[#fff7ed] p-4">
          <div className="text-sm font-semibold text-[#c2410c]">A 类重点客户</div>
          <div className="mt-1 text-sm">
            专属沟通频率：{customer.aFrequencyDays || customer.frequencyDays} 天
          </div>
          <div className="text-sm">沟通重点：{customer.aFocus || "尚未填写"}</div>
        </div>
      ) : null}

      {editing ? (
        <CustomerForm
          initial={customer}
          dictionaries={settings.dictionaries}
          customFields={settings.customFields}
          submitLabel="保存修改"
          onSubmit={async (payload) => {
            await api(`/api/customers/${customer.id}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            });
            setEditing(false);
            await load();
          }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="card p-5">
            <h2 className="mb-4 text-lg font-semibold">客户资料</h2>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm">
              <Item label="联系人" value={`${customer.contactName} ${customer.title}`} />
              <Item label="邮箱" value={customer.email} />
              <Item label="电话 / WhatsApp" value={customer.phone} />
              <Item label="时区" value={customer.timezone} />
              <Item label="来源" value={customer.source} />
              <Item label="阶段" value={customer.stage} />
              <Item label="产品兴趣" value={customer.products.join("、")} />
              <Item label="营销许可" value={customer.marketingConsent} />
              <Item label="询盘到达" value={formatDateTime(customer.inquiryAt)} />
              <Item label="首次人工回复" value={formatDateTime(customer.firstReplyAt)} />
              <Item label="最后联系" value={formatDateTime(customer.lastContactAt)} />
              <Item label="下次应跟进" value={formatDateTime(customer.nextFollowupAt)} />
              <Item label="下一步动作" value={customer.nextAction} />
              <Item
                label="预计成交金额"
                value={
                  customer.amount == null ? "—" : `${customer.amount} ${customer.currency}`
                }
              />
              <Item
                label="复购情况"
                value={`${customer.repurchaseStatus} · ${customer.repurchaseCount} 次`}
              />
              <Item label="最近复购" value={formatDateTime(customer.lastRepurchaseAt)} />
              {settings.customFields
                .filter((field) => field.active)
                .map((field) => (
                  <Item
                    key={field.id}
                    label={field.label}
                    value={formatCustom(customer.customValues[field.key])}
                  />
                ))}
              <div className="sm:col-span-2">
                <div className="text-[#5d6b73]">备注</div>
                <div className="mt-1 whitespace-pre-wrap">{customer.notes || "—"}</div>
              </div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 text-lg font-semibold">跟进时间线</h2>
            <div className="space-y-4">
              {followups.map((item) => (
                <div key={item.id} className="border-l-2 border-[#1a7a72] pl-3">
                  <div className="text-xs text-[#5d6b73]">{formatDateTime(item.happenedAt)}</div>
                  <div className="font-medium">
                    {item.method} · {item.direction === "inbound" ? "客户回复" : "我方跟进"}
                  </div>
                  <div className="text-sm">{item.summary}</div>
                  {item.nextAction ? (
                    <div className="text-xs text-[#5d6b73]">下一步：{item.nextAction}</div>
                  ) : null}
                </div>
              ))}
              {followups.length === 0 ? (
                <div className="text-sm text-[#5d6b73]">暂无跟进记录。</div>
              ) : null}
            </div>
          </section>
        </div>
      )}

      {followOpen ? (
        <FollowupModal
          customer={customer}
          methods={settings.dictionaries.filter(
            (item) => item.category === "followup_method" && item.active,
          )}
          onClose={() => setFollowOpen(false)}
          onSaved={() => {
            setFollowOpen(false);
            load();
          }}
        />
      ) : null}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[#5d6b73]">{label}</div>
      <div className="mt-1">{value || "—"}</div>
    </div>
  );
}

function formatCustom(value: unknown) {
  if (value == null || value === "") return "—";
  if (Array.isArray(value)) return value.join("、");
  if (typeof value === "boolean") return value ? "是" : "否";
  return String(value);
}
