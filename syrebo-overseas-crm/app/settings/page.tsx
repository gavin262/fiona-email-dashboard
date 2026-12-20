"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { CustomField, DictCategory, GradeRule, ReminderRules, SettingsPayload } from "@/lib/types";

const DICT_TABS: Array<{ key: DictCategory; label: string }> = [
  { key: "type", label: "客户类型" },
  { key: "source", label: "询盘来源" },
  { key: "stage", label: "销售阶段" },
  { key: "product", label: "产品兴趣" },
  { key: "owner", label: "负责人" },
  { key: "country", label: "国家/地区" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [grades, setGrades] = useState<GradeRule[]>([]);
  const [reminders, setReminders] = useState<ReminderRules | null>(null);
  const [message, setMessage] = useState("");
  const [dictCategory, setDictCategory] = useState<DictCategory>("type");
  const [newDict, setNewDict] = useState("");
  const [fieldForm, setFieldForm] = useState({
    label: "",
    fieldType: "text" as CustomField["fieldType"],
    options: "",
  });

  async function load() {
    const data = await api<SettingsPayload>("/api/settings");
    setSettings(data);
    setGrades(data.grades);
    setReminders(data.reminders);
  }

  useEffect(() => {
    load();
  }, []);

  if (!settings || !reminders) return <div>正在加载设置…</div>;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">规则与字段设置</h1>
        <p className="mt-1 text-sm text-[#5d6b73]">
          可在线修改分层规则、提醒阈值、字典选项和自定义字段。未知责任人默认对接张茜 (Rachel)。
        </p>
      </div>
      {message ? <div className="text-sm text-[#0f766e]">{message}</div> : null}

      <section className="card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">客户分层规则（A–E）</h2>
          <button
            className="btn btn-ghost text-sm"
            onClick={async () => {
              await api("/api/settings", {
                method: "PUT",
                body: JSON.stringify({ restoreDefaults: true }),
              });
              await load();
              setMessage("已恢复默认分层、提醒与字典规则。");
            }}
          >
            恢复默认规则
          </button>
        </div>
        {grades.map((grade, index) => (
          <div key={grade.code} className="grid gap-3 rounded-2xl border border-[#e4ddd0] p-4 md:grid-cols-2">
            <label className="field">
              <span>{grade.code} 类名称</span>
              <input
                value={grade.name}
                onChange={(event) => {
                  const next = [...grades];
                  next[index] = { ...grade, name: event.target.value };
                  setGrades(next);
                }}
              />
            </label>
            <label className="field">
              <span>颜色</span>
              <input
                type="color"
                value={grade.color}
                onChange={(event) => {
                  const next = [...grades];
                  next[index] = { ...grade, color: event.target.value };
                  setGrades(next);
                }}
              />
            </label>
            <label className="field md:col-span-2">
              <span>说明</span>
              <textarea
                value={grade.description}
                onChange={(event) => {
                  const next = [...grades];
                  next[index] = { ...grade, description: event.target.value };
                  setGrades(next);
                }}
              />
            </label>
            <label className="field">
              <span>默认跟进周期（天）</span>
              <input
                type="number"
                value={grade.defaultDays}
                onChange={(event) => {
                  const next = [...grades];
                  next[index] = { ...grade, defaultDays: Number(event.target.value) };
                  setGrades(next);
                }}
              />
            </label>
            {grade.code === "A" ? (
              <label className="field">
                <span>已成交维护周期（天，可配至 45）</span>
                <input
                  type="number"
                  value={grade.wonDays ?? 30}
                  onChange={(event) => {
                    const next = [...grades];
                    next[index] = { ...grade, wonDays: Number(event.target.value) };
                    setGrades(next);
                  }}
                />
              </label>
            ) : null}
          </div>
        ))}
        <button
          className="btn btn-primary"
          onClick={async () => {
            await api("/api/settings", { method: "PUT", body: JSON.stringify({ grades }) });
            setMessage("分层规则已保存。");
          }}
        >
          保存分层规则
        </button>
      </section>

      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">提醒规则</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="field">
            <span>新询盘首次回复时限（小时）</span>
            <input
              type="number"
              value={reminders.firstReplyHours}
              onChange={(event) =>
                setReminders({ ...reminders, firstReplyHours: Number(event.target.value) })
              }
            />
          </label>
          <label className="field">
            <span>即将超时提前量（小时）</span>
            <input
              type="number"
              value={reminders.approachingHours}
              onChange={(event) =>
                setReminders({ ...reminders, approachingHours: Number(event.target.value) })
              }
            />
          </label>
          <label className="field">
            <span>我方回复后未回二次跟进（自然日）</span>
            <input
              type="number"
              value={reminders.secondFollowupDays}
              onChange={(event) =>
                setReminders({ ...reminders, secondFollowupDays: Number(event.target.value) })
              }
            />
          </label>
          <label className="field">
            <span>已成交客户未联系提醒（天）</span>
            <input
              type="number"
              value={reminders.wonContactDays}
              onChange={(event) =>
                setReminders({ ...reminders, wonContactDays: Number(event.target.value) })
              }
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={reminders.publicSeaCountsOverdue}
            onChange={(event) =>
              setReminders({ ...reminders, publicSeaCountsOverdue: event.target.checked })
            }
          />
          公海 / 国内公海计入销售个人逾期
        </label>
        <p className="text-sm text-[#5d6b73]">
          口径说明：公海与国内公海默认不计销售个人逾期。未知责任人默认对接张茜 (Rachel)。
        </p>
        <button
          className="btn btn-primary"
          onClick={async () => {
            await api("/api/settings", { method: "PUT", body: JSON.stringify({ reminders }) });
            setMessage("提醒规则已保存。");
          }}
        >
          保存提醒规则
        </button>
      </section>

      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">字典选项</h2>
        <div className="flex flex-wrap gap-2">
          {DICT_TABS.map((tab) => (
            <button
              key={tab.key}
              className={`rounded-full px-3 py-1.5 text-sm ${
                dictCategory === tab.key ? "bg-[#0f4c5c] text-white" : "border border-[#e4ddd0] bg-white"
              }`}
              onClick={() => setDictCategory(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {settings.dictionaries
            .filter((item) => item.category === dictCategory)
            .map((item) => (
              <div key={item.id} className="flex items-center gap-2">
                <input
                  className="flex-1 rounded-xl border border-[#e4ddd0] px-3 py-2"
                  defaultValue={item.value}
                  onBlur={async (event) => {
                    await api("/api/settings", {
                      method: "POST",
                      body: JSON.stringify({
                        kind: "dict",
                        dict: { ...item, value: event.target.value, label: event.target.value },
                      }),
                    });
                    await load();
                  }}
                />
                <button
                  className="btn btn-ghost text-sm"
                  onClick={async () => {
                    await api("/api/settings", {
                      method: "POST",
                      body: JSON.stringify({
                        kind: "dict",
                        dict: { ...item, active: !item.active },
                      }),
                    });
                    await load();
                  }}
                >
                  {item.active ? "停用" : "启用"}
                </button>
              </div>
            ))}
        </div>
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-xl border border-[#e4ddd0] px-3 py-2"
            placeholder="新增选项"
            value={newDict}
            onChange={(event) => setNewDict(event.target.value)}
          />
          <button
            className="btn btn-primary"
            onClick={async () => {
              await api("/api/settings", {
                method: "POST",
                body: JSON.stringify({
                  kind: "dict",
                  dict: { category: dictCategory, value: newDict },
                }),
              });
              setNewDict("");
              await load();
            }}
          >
            新增
          </button>
        </div>
      </section>

      <section className="card p-5 space-y-4">
        <h2 className="text-lg font-semibold">自定义字段</h2>
        {settings.customFields.map((field) => (
          <div key={field.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4ddd0] p-3">
            <div>
              <div className="font-medium">{field.label}</div>
              <div className="text-xs text-[#5d6b73]">
                {field.fieldType} · {field.active ? "启用" : "停用"} · {field.showInList ? "列表展示" : "列表隐藏"}
              </div>
            </div>
            <button
              className="btn btn-ghost text-sm"
              onClick={async () => {
                await api("/api/settings", {
                  method: "POST",
                  body: JSON.stringify({
                    kind: "field",
                    field: { ...field, active: !field.active },
                  }),
                });
                await load();
              }}
            >
              {field.active ? "停用" : "启用"}
            </button>
          </div>
        ))}
        <div className="grid gap-3 md:grid-cols-3">
          <input
            className="rounded-xl border border-[#e4ddd0] px-3 py-2"
            placeholder="字段名称"
            value={fieldForm.label}
            onChange={(event) => setFieldForm({ ...fieldForm, label: event.target.value })}
          />
          <select
            className="rounded-xl border border-[#e4ddd0] px-3 py-2"
            value={fieldForm.fieldType}
            onChange={(event) =>
              setFieldForm({ ...fieldForm, fieldType: event.target.value as CustomField["fieldType"] })
            }
          >
            <option value="text">文本</option>
            <option value="number">数字</option>
            <option value="date">日期</option>
            <option value="select">单选</option>
            <option value="multiselect">多选</option>
            <option value="boolean">开关</option>
          </select>
          <input
            className="rounded-xl border border-[#e4ddd0] px-3 py-2"
            placeholder="单选/多选选项，用逗号分隔"
            value={fieldForm.options}
            onChange={(event) => setFieldForm({ ...fieldForm, options: event.target.value })}
          />
        </div>
        <button
          className="btn btn-primary"
          onClick={async () => {
            await api("/api/settings", {
              method: "POST",
              body: JSON.stringify({
                kind: "field",
                field: {
                  label: fieldForm.label,
                  fieldType: fieldForm.fieldType,
                  options: fieldForm.options
                    .split(/[,，]/)
                    .map((item) => item.trim())
                    .filter(Boolean),
                  showInList: true,
                },
              }),
            });
            setFieldForm({ label: "", fieldType: "text", options: "" });
            await load();
            setMessage("自定义字段已新增，将出现在录入表单、详情和列表中。");
          }}
        >
          新增自定义字段
        </button>
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="text-lg font-semibold">示例数据</h2>
        <p className="text-sm text-[#5d6b73]">
          当前示例数据 {settings.sampleCount} 条，客户总数 {settings.customerCount} 条。示例记录均标注「示例数据」，不含真实客户隐私。
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            className="btn btn-danger"
            onClick={async () => {
              if (!confirm("确认清空全部示例数据？正式录入的客户会保留。")) return;
              await api("/api/sample-data", { method: "POST", body: JSON.stringify({ action: "clear" }) });
              await load();
              setMessage("示例数据已清空。");
            }}
          >
            清空示例数据
          </button>
          <button
            className="btn btn-ghost"
            onClick={async () => {
              await api("/api/sample-data", {
                method: "POST",
                body: JSON.stringify({ action: "restore" }),
              });
              await load();
              setMessage("示例数据已重新载入。");
            }}
          >
            重新载入示例数据
          </button>
        </div>
      </section>
    </div>
  );
}
