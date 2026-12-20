"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CustomerForm } from "@/components/CustomerForm";
import { api } from "@/lib/client";
import type { CustomerComputed, SettingsPayload } from "@/lib/types";

export default function NewCustomerPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<SettingsPayload | null>(null);

  useEffect(() => {
    api<SettingsPayload>("/api/settings").then(setSettings);
  }, []);

  if (!settings) return <div>正在加载表单…</div>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">新建客户</h1>
        <p className="mt-1 text-sm text-[#5d6b73]">
          未知责任人将默认对接张茜 (Rachel)。A 类客户请填写专属沟通频率与沟通重点。
        </p>
      </div>
      <CustomerForm
        dictionaries={settings.dictionaries}
        customFields={settings.customFields}
        submitLabel="保存客户"
        onSubmit={async (payload) => {
          const result = await api<{ customer: CustomerComputed }>("/api/customers", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          router.push(`/customers/${result.customer.id}`);
        }}
      />
    </div>
  );
}
