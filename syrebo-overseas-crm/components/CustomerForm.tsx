"use client";

import { useMemo, useState } from "react";
import { TIMEZONES } from "@/lib/defaults";
import { fromDatetimeLocal, toDatetimeLocal } from "@/lib/rules";
import type { CustomField, CustomerComputed, DictItem, GradeCode } from "@/lib/types";

type Props = {
  initial?: Partial<CustomerComputed>;
  dictionaries: DictItem[];
  customFields: CustomField[];
  submitLabel: string;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
};

function options(dictionaries: DictItem[], category: string) {
  return dictionaries.filter((item) => item.category === category && item.active);
}

export function CustomerForm({
  initial,
  dictionaries,
  customFields,
  submitLabel,
  onSubmit,
}: Props) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [grade, setGrade] = useState<GradeCode>((initial?.grade as GradeCode) || "C");
  const [products, setProducts] = useState<string[]>(initial?.products || []);
  const [customValues, setCustomValues] = useState<Record<string, unknown>>(
    initial?.customValues || {},
  );
  const activeFields = useMemo(
    () => customFields.filter((field) => field.active),
    [customFields],
  );

  async function handleSubmit(formData: FormData) {
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        orgName: String(formData.get("orgName") || ""),
        contactName: String(formData.get("contactName") || ""),
        title: String(formData.get("title") || ""),
        country: String(formData.get("country") || ""),
        timezone: String(formData.get("timezone") || ""),
        email: String(formData.get("email") || ""),
        phone: String(formData.get("phone") || ""),
        customerType: String(formData.get("customerType") || ""),
        grade,
        source: String(formData.get("source") || ""),
        products,
        owner: String(formData.get("owner") || ""),
        stage: String(formData.get("stage") || ""),
        inquiryAt: fromDatetimeLocal(String(formData.get("inquiryAt") || "")),
        firstReplyAt: fromDatetimeLocal(String(formData.get("firstReplyAt") || "")),
        lastContactAt: fromDatetimeLocal(String(formData.get("lastContactAt") || "")),
        nextFollowupAt: fromDatetimeLocal(String(formData.get("nextFollowupAt") || "")),
        nextFollowupManual: formData.get("nextFollowupManual") === "on",
        nextAction: String(formData.get("nextAction") || ""),
        amount: formData.get("amount") ? Number(formData.get("amount")) : null,
        currency: String(formData.get("currency") || "USD"),
        repurchaseStatus: String(formData.get("repurchaseStatus") || ""),
        repurchaseCount: Number(formData.get("repurchaseCount") || 0),
        lastRepurchaseAt: fromDatetimeLocal(String(formData.get("lastRepurchaseAt") || "")),
        marketingConsent: String(formData.get("marketingConsent") || ""),
        notes: String(formData.get("notes") || ""),
        aFrequencyDays:
          grade === "A" && formData.get("aFrequencyDays")
            ? Number(formData.get("aFrequencyDays"))
            : null,
        aFocus: grade === "A" ? String(formData.get("aFocus") || "") : "",
        customValues,
      };
      await onSubmit(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <section className="card p-5">
        <h2 className="mb-4 text-lg font-semibold">基础信息</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="field">
            <span>客户/机构名称 *</span>
            <input name="orgName" required defaultValue={initial?.orgName || ""} />
          </label>
          <label className="field">
            <span>联系人</span>
            <input name="contactName" defaultValue={initial?.contactName || ""} />
          </label>
          <label className="field">
            <span>职位</span>
            <input name="title" defaultValue={initial?.title || ""} />
          </label>
          <label className="field">
            <span>国家/地区</span>
            <select name="country" defaultValue={initial?.country || ""}>
              <option value="">请选择</option>
              {options(dictionaries, "country").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>时区</span>
            <select name="timezone" defaultValue={initial?.timezone || ""}>
              <option value="">请选择</option>
              {TIMEZONES.map((zone) => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>邮箱</span>
            <input name="email" type="email" defaultValue={initial?.email || ""} />
          </label>
          <label className="field">
            <span>电话 / WhatsApp</span>
            <input name="phone" defaultValue={initial?.phone || ""} />
          </label>
        </div>
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-semibold">业务字段</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="field">
            <span>客户类型</span>
            <select name="customerType" defaultValue={initial?.customerType || ""}>
              <option value="">请选择</option>
              {options(dictionaries, "type").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>客户等级</span>
            <select value={grade} onChange={(event) => setGrade(event.target.value as GradeCode)}>
              {["A", "B", "C", "D", "E"].map((code) => (
                <option key={code} value={code}>
                  {code} 类
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>新询盘来源</span>
            <select name="source" defaultValue={initial?.source || ""}>
              <option value="">请选择</option>
              {options(dictionaries, "source").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>负责人</span>
            <select name="owner" defaultValue={initial?.owner || ""}>
              <option value="">未知责任人默认对接张茜 (Rachel)</option>
              {options(dictionaries, "owner").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>当前阶段</span>
            <select name="stage" defaultValue={initial?.stage || "新询盘待首复"}>
              {options(dictionaries, "stage").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>营销许可</span>
            <select name="marketingConsent" defaultValue={initial?.marketingConsent || "仅限业务跟进"}>
              {options(dictionaries, "consent").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-sm text-[#5d6b73]">产品兴趣（多选）</div>
          <div className="flex flex-wrap gap-2">
            {options(dictionaries, "product").map((item) => {
              const checked = products.includes(item.value);
              return (
                <button
                  type="button"
                  key={item.id}
                  className={`rounded-full border px-3 py-1 text-sm ${
                    checked ? "border-[#0f4c5c] bg-[#0f4c5c] text-white" : "border-[#e4ddd0] bg-white"
                  }`}
                  onClick={() =>
                    setProducts((prev) =>
                      checked ? prev.filter((value) => value !== item.value) : [...prev, item.value],
                    )
                  }
                >
                  {item.value}
                </button>
              );
            })}
          </div>
        </div>

        {grade === "A" ? (
          <div className="mt-4 grid gap-4 rounded-2xl border border-[#fdba74] bg-[#fff7ed] p-4 md:grid-cols-2">
            <label className="field">
              <span>A 类专属沟通频率（天）</span>
              <input
                name="aFrequencyDays"
                type="number"
                min={1}
                placeholder="如 3 / 7 / 14 / 30 或自定义"
                defaultValue={initial?.aFrequencyDays ?? ""}
              />
            </label>
            <label className="field">
              <span>A 类沟通重点</span>
              <input
                name="aFocus"
                placeholder="如推进样机评估、注册证与授权跟进、季度复购与培训"
                defaultValue={initial?.aFocus || ""}
              />
            </label>
          </div>
        ) : null}
      </section>

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-semibold">跟进与成交</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="field">
            <span>询盘到达时间</span>
            <input name="inquiryAt" type="datetime-local" defaultValue={toDatetimeLocal(initial?.inquiryAt)} />
          </label>
          <label className="field">
            <span>首次人工回复时间</span>
            <input
              name="firstReplyAt"
              type="datetime-local"
              defaultValue={toDatetimeLocal(initial?.firstReplyAt)}
            />
          </label>
          <label className="field">
            <span>最后联系时间</span>
            <input
              name="lastContactAt"
              type="datetime-local"
              defaultValue={toDatetimeLocal(initial?.lastContactAt)}
            />
          </label>
          <label className="field">
            <span>下一次应跟进时间</span>
            <input
              name="nextFollowupAt"
              type="datetime-local"
              defaultValue={toDatetimeLocal(initial?.nextFollowupAt)}
            />
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input
              type="checkbox"
              name="nextFollowupManual"
              defaultChecked={Boolean(initial?.nextFollowupManual)}
            />
            手动锁定下一次跟进时间（不勾选则按分层规则自动计算）
          </label>
          <label className="field md:col-span-2">
            <span>下一步动作</span>
            <input name="nextAction" defaultValue={initial?.nextAction || ""} />
          </label>
          <label className="field">
            <span>预计成交金额</span>
            <input name="amount" type="number" step="0.01" defaultValue={initial?.amount ?? ""} />
          </label>
          <label className="field">
            <span>币种</span>
            <select name="currency" defaultValue={initial?.currency || "USD"}>
              {options(dictionaries, "currency").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>复购情况</span>
            <select name="repurchaseStatus" defaultValue={initial?.repurchaseStatus || "首单未成交"}>
              {options(dictionaries, "repurchase").map((item) => (
                <option key={item.id}>{item.value}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>复购次数</span>
            <input
              name="repurchaseCount"
              type="number"
              min={0}
              defaultValue={initial?.repurchaseCount ?? 0}
            />
          </label>
          <label className="field">
            <span>最近复购日期</span>
            <input
              name="lastRepurchaseAt"
              type="datetime-local"
              defaultValue={toDatetimeLocal(initial?.lastRepurchaseAt)}
            />
          </label>
          <label className="field md:col-span-2">
            <span>备注</span>
            <textarea name="notes" defaultValue={initial?.notes || ""} />
          </label>
        </div>
      </section>

      {activeFields.length ? (
        <section className="card p-5">
          <h2 className="mb-4 text-lg font-semibold">自定义字段</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {activeFields.map((field) => (
              <CustomFieldInput
                key={field.id}
                field={field}
                value={customValues[field.key]}
                onChange={(value) =>
                  setCustomValues((prev) => ({ ...prev, [field.key]: value }))
                }
              />
            ))}
          </div>
        </section>
      ) : null}

      {error ? <div className="text-sm text-[#b42318]">{error}</div> : null}
      <button className="btn btn-primary" disabled={saving}>
        {saving ? "保存中…" : submitLabel}
      </button>
    </form>
  );
}

function CustomFieldInput({
  field,
  value,
  onChange,
}: {
  field: CustomField;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (field.fieldType === "boolean") {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(event) => onChange(event.target.checked)}
        />
        {field.label}
      </label>
    );
  }
  if (field.fieldType === "select") {
    return (
      <label className="field">
        <span>{field.label}</span>
        <select value={String(value ?? "")} onChange={(event) => onChange(event.target.value)}>
          <option value="">请选择</option>
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
    );
  }
  if (field.fieldType === "multiselect") {
    const selected = Array.isArray(value) ? (value as string[]) : [];
    return (
      <div className="field">
        <span>{field.label}</span>
        <div className="flex flex-wrap gap-2">
          {field.options.map((option) => {
            const checked = selected.includes(option);
            return (
              <button
                type="button"
                key={option}
                className={`rounded-full border px-3 py-1 text-sm ${
                  checked ? "border-[#0f4c5c] bg-[#0f4c5c] text-white" : "border-[#e4ddd0] bg-white"
                }`}
                onClick={() =>
                  onChange(
                    checked ? selected.filter((item) => item !== option) : [...selected, option],
                  )
                }
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <label className="field">
      <span>{field.label}</span>
      <input
        type={field.fieldType === "number" ? "number" : field.fieldType === "date" ? "date" : "text"}
        value={value == null ? "" : String(value)}
        onChange={(event) =>
          onChange(field.fieldType === "number" ? Number(event.target.value) : event.target.value)
        }
      />
    </label>
  );
}
