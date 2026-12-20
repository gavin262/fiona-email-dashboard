import type { CustomerComputed, GradeRule } from "@/lib/types";

export function GradeBadge({
  grade,
  grades,
}: {
  grade: string;
  grades?: GradeRule[];
}) {
  const rule = grades?.find((item) => item.code === grade);
  const color = rule?.color || "#64748B";
  return (
    <span className="badge whitespace-nowrap" style={{ background: `${color}18`, color }}>
      {grade} 类
    </span>
  );
}

export function StatusPills({ customer }: { customer: CustomerComputed }) {
  return (
    <div className="flex flex-wrap gap-1">
      {customer.isSample ? (
        <span className="badge bg-[#eef2ff] text-[#3730a3]">示例数据</span>
      ) : null}
      {customer.reply48Status === "approaching" ? (
        <span className="badge bg-[#fff7ed] text-[#b45309]">{customer.reply48Label}</span>
      ) : null}
      {customer.reply48Status === "pending" ? (
        <span className="badge bg-[#fffbeb] text-[#a16207]">{customer.reply48Label}</span>
      ) : null}
      {customer.reply48Status === "overdue" ? (
        <span className="badge bg-[#fef2f2] text-[#b42318]">{customer.reply48Label}</span>
      ) : null}
      {customer.overdue ? (
        <span className="badge bg-[#fef2f2] text-[#b42318]">逾期 {customer.overdueDays} 天</span>
      ) : null}
      {customer.needsSecondFollowup ? (
        <span className="badge bg-[#fff7ed] text-[#c2410c]">3 天未回，需二次跟进</span>
      ) : null}
      {customer.wonMaintenanceDue ? (
        <span className="badge bg-[#f5f3ff] text-[#6d28d9]">成交客户超期未联系</span>
      ) : null}
      {customer.publicSea ? (
        <span className="badge bg-[#f1f5f9] text-[#475569]">公海不计个人逾期</span>
      ) : null}
    </div>
  );
}
