"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { fromDatetimeLocal, toDatetimeLocal } from "@/lib/rules";
import type { CustomerComputed, DictItem } from "@/lib/types";

export function FollowupModal({
  customer,
  methods,
  onClose,
  onSaved,
}: {
  customer: CustomerComputed;
  methods: DictItem[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(formData: FormData) {
    setSaving(true);
    setError("");
    try {
      await api(`/api/customers/${customer.id}/followups`, {
        method: "POST",
        body: JSON.stringify({
          happenedAt: fromDatetimeLocal(String(formData.get("happenedAt") || "")),
          method: String(formData.get("method") || "邮件"),
          direction: String(formData.get("direction") || "outbound"),
          summary: String(formData.get("summary") || ""),
          nextAction: String(formData.get("nextAction") || ""),
        }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30 p-4 sm:items-center">
      <form action={submit} className="card w-full max-w-lg p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-lg font-semibold">记录跟进</div>
            <div className="text-sm text-[#5d6b73]">{customer.orgName}</div>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            关闭
          </button>
        </div>
        <div className="grid gap-3">
          <label className="field">
            <span>跟进时间</span>
            <input
              name="happenedAt"
              type="datetime-local"
              defaultValue={toDatetimeLocal(new Date().toISOString())}
            />
          </label>
          <label className="field">
            <span>方式</span>
            <select name="method" defaultValue="邮件">
              {methods.map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>方向</span>
            <select name="direction" defaultValue="outbound">
              <option value="outbound">我方跟进</option>
              <option value="inbound">客户回复</option>
            </select>
          </label>
          <label className="field">
            <span>跟进摘要</span>
            <textarea name="summary" required />
          </label>
          <label className="field">
            <span>下一步动作</span>
            <input name="nextAction" defaultValue={customer.nextAction} />
          </label>
        </div>
        {error ? <div className="mt-3 text-sm text-[#b42318]">{error}</div> : null}
        <button className="btn btn-primary mt-4 w-full" disabled={saving}>
          {saving ? "保存中…" : "保存跟进并更新逾期状态"}
        </button>
      </form>
    </div>
  );
}
