import type { DictCategory, GradeRule, ReminderRules } from "./types";

export const PUBLIC_SEA_OWNERS = ["公海", "国内公海"] as const;

export const DEFAULT_GRADES: GradeRule[] = [
  {
    code: "A",
    name: "A 类（高优先级 / 重点客户）",
    description:
      "样机评估、产品培训、注册/认证、合同谈判、核心成交客户或高意向代理/重点医院诊所。默认跟进周期 7 天；已成交维护默认 30 天，可配至 45 天。可为每位 A 类客户单独设置专属沟通频率与沟通重点。",
    defaultDays: 7,
    wonDays: 30,
    color: "#C2410C",
    sortOrder: 1,
  },
  {
    code: "B",
    name: "B 类（中优先级 / 活跃询盘）",
    description: "需求明确、持续沟通中的询盘客户。默认跟进周期 14 天。",
    defaultDays: 14,
    wonDays: null,
    color: "#B45309",
    sortOrder: 2,
  },
  {
    code: "C",
    name: "C 类（低优先级 / 初期或培育线索）",
    description: "初期接触或暂缓客户。默认跟进周期 30 天。",
    defaultDays: 30,
    wonDays: null,
    color: "#1D4ED8",
    sortOrder: 3,
  },
  {
    code: "D",
    name: "D 类（持续无回复 / 长周期培育）",
    description: "多次跟进未回复客户。默认 90 天（3 个月），或在大促/营销活动节点再触达。",
    defaultDays: 90,
    wonDays: null,
    color: "#6D28D9",
    sortOrder: 4,
  },
  {
    code: "E",
    name: "E 类（归档 / 暂不跟进 / 无效）",
    description: "明确无意向、退订或归档客户，不计入逾期。",
    defaultDays: 0,
    wonDays: null,
    color: "#64748B",
    sortOrder: 5,
  },
];

export const DEFAULT_REMINDERS: ReminderRules = {
  firstReplyHours: 48,
  approachingHours: 12,
  secondFollowupDays: 3,
  wonContactDays: 30,
  publicSeaCountsOverdue: false,
  unknownOwnerDefault: "张茜 (Rachel)",
};

export const WON_STAGES = ["已成交", "持续维护"];

export const STAGE_ORDER = [
  "新询盘待首复",
  "初步沟通",
  "方案报价",
  "样机评估",
  "产品培训",
  "注册授权",
  "合同谈判",
  "已成交",
  "持续维护",
  "暂缓/流失",
];

export const DEFAULT_DICTIONARIES: Record<DictCategory, string[]> = {
  type: ["医院", "诊所", "专业代理", "KOL", "个人患者"],
  source: [
    "官网表单",
    "info@邮箱",
    "Meta广告",
    "国际展会",
    "社媒KOL",
    "Shopify独立站",
    "老客转介绍",
  ],
  stage: STAGE_ORDER,
  product: [
    "SY-HRC12 康复手套",
    "SY-C10 康复手套",
    "医用款康复手套",
    "SY-HR08E",
    "EasyWalk 助行外骨骼",
    "Smart Lifting 动态减重步态系统",
    "SY-UH01 动态臂架",
    "上肢康复机器人",
  ],
  owner: [
    "张茜 (Rachel)",
    "汪佳怡 (Scarlett)",
    "孙楠飞 (Arthur)",
    "刘利文 (Fiona)",
    "公海",
    "国内公海",
  ],
  followup_method: ["邮件", "WhatsApp", "视频会议", "电话", "展会", "其他"],
  currency: ["USD", "EUR", "CNY"],
  repurchase: ["首单未成交", "已首单", "复购洽谈中", "已复购"],
  consent: ["允许营销触达", "仅限业务跟进", "已退订"],
  country: [
    "美国",
    "德国",
    "英国",
    "法国",
    "西班牙",
    "意大利",
    "澳大利亚",
    "加拿大",
    "日本",
    "阿联酋",
    "巴西",
    "墨西哥",
    "印度",
    "土耳其",
    "沙特阿拉伯",
    "荷兰",
    "韩国",
    "新加坡",
  ],
};

export const TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "America/Mexico_City",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Europe/Madrid",
  "Europe/Rome",
  "Europe/Istanbul",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Australia/Sydney",
  "Pacific/Auckland",
];
