import { getDb } from "./db";
import { DEFAULT_GRADES } from "./defaults";
import { addDays, computeNextFollowup, nowIso } from "./rules";
import type { GradeCode } from "./types";

type SampleFollowup = {
  hoursAgo: number;
  method: string;
  direction: "outbound" | "inbound";
  summary: string;
  nextAction: string;
};

type SampleCustomer = {
  orgName: string;
  contactName: string;
  title: string;
  country: string;
  timezone: string;
  email: string;
  phone: string;
  customerType: string;
  grade: "A" | "B" | "C" | "D" | "E";
  source: string;
  products: string[];
  owner: string;
  stage: string;
  inquiryHoursAgo: number;
  firstReplyHoursAgo: number | null;
  lastContactHoursAgo: number | null;
  nextAction: string;
  amount: number | null;
  currency: string;
  repurchaseStatus: string;
  repurchaseCount: number;
  lastRepurchaseDaysAgo: number | null;
  marketingConsent: string;
  notes: string;
  aFrequencyDays: number | null;
  aFocus: string;
  customRegion: string;
  followups: SampleFollowup[];
};

const SAMPLES: SampleCustomer[] = [
  {
    orgName: "【示例数据】Rhein Rehab Hospital",
    contactName: "Sample Contact Lena",
    title: "康复科主任",
    country: "德国",
    timezone: "Europe/Berlin",
    email: "lena.sample@example.syrebo.test",
    phone: "+00 0000 1001",
    customerType: "医院",
    grade: "A",
    source: "国际展会",
    products: ["SY-HRC12 康复手套", "上肢康复机器人"],
    owner: "张茜 (Rachel)",
    stage: "样机评估",
    inquiryHoursAgo: 24 * 20,
    firstReplyHoursAgo: 24 * 19,
    lastContactHoursAgo: 24 * 10,
    nextAction: "跟进样机评估反馈并确认培训档期",
    amount: 86000,
    currency: "EUR",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "仅限业务跟进",
    notes: "【示例数据】虚构医院客户，用于演示 A 类自定义 3 天沟通频率与逾期跟进。",
    aFrequencyDays: 3,
    aFocus: "推进样机评估与科室培训排期",
    customRegion: "欧盟 CE",
    followups: [
      {
        hoursAgo: 24 * 19,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】发送产品资料与样机评估方案。",
        nextAction: "确认样机到院时间",
      },
      {
        hoursAgo: 24 * 10,
        method: "视频会议",
        direction: "outbound",
        summary: "【示例】与康复科沟通评估流程，对方尚未反馈结果。",
        nextAction: "跟进样机评估反馈",
      },
    ],
  },
  {
    orgName: "【示例数据】Gulf Mobility Trading",
    contactName: "Sample Contact Omar",
    title: "采购总监",
    country: "阿联酋",
    timezone: "Asia/Dubai",
    email: "omar.sample@example.syrebo.test",
    phone: "+00 0000 1002",
    customerType: "专业代理",
    grade: "A",
    source: "老客转介绍",
    products: ["EasyWalk 助行外骨骼", "Smart Lifting 动态减重步态系统"],
    owner: "汪佳怡 (Scarlett)",
    stage: "持续维护",
    inquiryHoursAgo: 24 * 200,
    firstReplyHoursAgo: 24 * 199,
    lastContactHoursAgo: 24 * 12,
    nextAction: "确认季度复购清单与培训计划",
    amount: 120000,
    currency: "USD",
    repurchaseStatus: "已复购",
    repurchaseCount: 2,
    lastRepurchaseDaysAgo: 40,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】虚构代理商，用于演示已成交维护与复购案例。",
    aFrequencyDays: 30,
    aFocus: "季度复购与渠道培训",
    customRegion: "其他/待定",
    followups: [
      {
        hoursAgo: 24 * 40,
        method: "WhatsApp",
        direction: "inbound",
        summary: "【示例】客户确认第二批复购订单。",
        nextAction: "安排发货与培训",
      },
      {
        hoursAgo: 24 * 12,
        method: "视频会议",
        direction: "outbound",
        summary: "【示例】回顾装机反馈并收集下一季度需求。",
        nextAction: "发送复购报价",
      },
    ],
  },
  {
    orgName: "【示例数据】Pacific Neuro Clinic",
    contactName: "Sample Contact Maya",
    title: "诊所运营经理",
    country: "美国",
    timezone: "America/Los_Angeles",
    email: "maya.sample@example.syrebo.test",
    phone: "+00 0000 1003",
    customerType: "诊所",
    grade: "A",
    source: "官网表单",
    products: ["医用款康复手套", "SY-HR08E"],
    owner: "孙楠飞 (Arthur)",
    stage: "新询盘待首复",
    inquiryHoursAgo: 40,
    firstReplyHoursAgo: null,
    lastContactHoursAgo: null,
    nextAction: "48 小时内完成首次人工回复",
    amount: 28000,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】虚构诊所，询盘已过约 40 小时，用于演示即将超 48h。",
    aFrequencyDays: 7,
    aFocus: "重点诊所首复与方案介绍",
    customRegion: "美国 FDA",
    followups: [],
  },
  {
    orgName: "【示例数据】Harbour Physio",
    contactName: "Sample Contact Noah",
    title: "物理治疗师",
    country: "澳大利亚",
    timezone: "Australia/Sydney",
    email: "noah.sample@example.syrebo.test",
    phone: "+00 0000 1004",
    customerType: "诊所",
    grade: "B",
    source: "Meta广告",
    products: ["SY-C10 康复手套"],
    owner: "刘利文 (Fiona)",
    stage: "新询盘待首复",
    inquiryHoursAgo: 60,
    firstReplyHoursAgo: null,
    lastContactHoursAgo: null,
    nextAction: "立即补做首次回复并致歉延误",
    amount: 6500,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "仅限业务跟进",
    notes: "【示例数据】虚构诊所，询盘已超过 48 小时未回复。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "其他/待定",
    followups: [],
  },
  {
    orgName: "【示例数据】Nordic Care Clinic",
    contactName: "Sample Contact Ella",
    title: "采购负责人",
    country: "英国",
    timezone: "Europe/London",
    email: "ella.sample@example.syrebo.test",
    phone: "+00 0000 1005",
    customerType: "诊所",
    grade: "B",
    source: "info@邮箱",
    products: ["SY-HRC12 康复手套", "SY-UH01 动态臂架"],
    owner: "张茜 (Rachel)",
    stage: "方案报价",
    inquiryHoursAgo: 24 * 8,
    firstReplyHoursAgo: 24 * 8 - 3,
    lastContactHoursAgo: 24 * 2,
    nextAction: "跟进报价反馈",
    amount: 18000,
    currency: "EUR",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】虚构活跃询盘诊所，处于方案报价阶段。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "欧盟 CE",
    followups: [
      {
        hoursAgo: 24 * 8 - 3,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】回复询盘并索取科室使用场景。",
        nextAction: "准备报价",
      },
      {
        hoursAgo: 24 * 2,
        method: "邮件",
        direction: "inbound",
        summary: "【示例】客户补充了患者量和预算区间。",
        nextAction: "发送正式报价",
      },
    ],
  },
  {
    orgName: "【示例数据】Maple Rehab Clinic",
    contactName: "Sample Contact Claire",
    title: "诊所负责人",
    country: "加拿大",
    timezone: "America/New_York",
    email: "claire.sample@example.syrebo.test",
    phone: "+00 0000 1006",
    customerType: "诊所",
    grade: "B",
    source: "Shopify独立站",
    products: ["SY-HR08E"],
    owner: "汪佳怡 (Scarlett)",
    stage: "初步沟通",
    inquiryHoursAgo: 24 * 6,
    firstReplyHoursAgo: 24 * 5,
    lastContactHoursAgo: 24 * 4,
    nextAction: "客户 3 天未回，安排二次跟进",
    amount: 9200,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "仅限业务跟进",
    notes: "【示例数据】我方回复后已满 3 个自然日客户未回复。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "美国 FDA",
    followups: [
      {
        hoursAgo: 24 * 5,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】首次回复并发送产品对比资料。",
        nextAction: "等待客户确认演示时间",
      },
    ],
  },
  {
    orgName: "【示例数据】Sao Paulo Rehab Center",
    contactName: "Sample Contact Bruno",
    title: "设备主管",
    country: "巴西",
    timezone: "America/Sao_Paulo",
    email: "bruno.sample@example.syrebo.test",
    phone: "+00 0000 1007",
    customerType: "医院",
    grade: "C",
    source: "国际展会",
    products: ["上肢康复机器人"],
    owner: "孙楠飞 (Arthur)",
    stage: "初步沟通",
    inquiryHoursAgo: 24 * 18,
    firstReplyHoursAgo: 24 * 17,
    lastContactHoursAgo: 24 * 10,
    nextAction: "发送葡语资料并确认预算周期",
    amount: 45000,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】初期接触医院线索。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "其他/待定",
    followups: [
      {
        hoursAgo: 24 * 17,
        method: "展会",
        direction: "outbound",
        summary: "【示例】展会交换名片后发送资料。",
        nextAction: "确认预算周期",
      },
    ],
  },
  {
    orgName: "【示例数据】Dr. Kenji Sato Clinic",
    contactName: "Sample Contact Kenji",
    title: "康复医学顾问",
    country: "日本",
    timezone: "Asia/Tokyo",
    email: "kenji.sample@example.syrebo.test",
    phone: "+00 0000 1008",
    customerType: "KOL",
    grade: "C",
    source: "社媒KOL",
    products: ["EasyWalk 助行外骨骼"],
    owner: "刘利文 (Fiona)",
    stage: "初步沟通",
    inquiryHoursAgo: 24 * 12,
    firstReplyHoursAgo: 24 * 11,
    lastContactHoursAgo: 24 * 5,
    nextAction: "邀请参加线上产品讲解",
    amount: null,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】虚构 KOL，用于内容合作培育。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "其他/待定",
    followups: [
      {
        hoursAgo: 24 * 11,
        method: "WhatsApp",
        direction: "outbound",
        summary: "【示例】感谢关注并介绍 EasyWalk 临床场景。",
        nextAction: "预约线上讲解",
      },
    ],
  },
  {
    orgName: "【示例数据】Giulia Rossi",
    contactName: "Sample Contact Giulia",
    title: "个人用户",
    country: "意大利",
    timezone: "Europe/Rome",
    email: "giulia.sample@example.syrebo.test",
    phone: "+00 0000 1009",
    customerType: "个人患者",
    grade: "C",
    source: "官网表单",
    products: ["SY-C10 康复手套"],
    owner: "公海",
    stage: "初步沟通",
    inquiryHoursAgo: 24 * 9,
    firstReplyHoursAgo: 24 * 8,
    lastContactHoursAgo: 24 * 8,
    nextAction: "公海线索，待分配后继续沟通适配型号",
    amount: 1800,
    currency: "EUR",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "仅限业务跟进",
    notes: "【示例数据】虚构个人患者，负责人为公海，默认不计个人逾期。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "欧盟 CE",
    followups: [
      {
        hoursAgo: 24 * 8,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】回复尺寸与居家训练问题。",
        nextAction: "等待对方确认型号",
      },
    ],
  },
  {
    orgName: "【示例数据】Indus Med Devices",
    contactName: "Sample Contact Priya",
    title: "渠道经理",
    country: "印度",
    timezone: "Asia/Kolkata",
    email: "priya.sample@example.syrebo.test",
    phone: "+00 0000 1010",
    customerType: "专业代理",
    grade: "D",
    source: "Meta广告",
    products: ["SY-HRC12 康复手套", "医用款康复手套"],
    owner: "张茜 (Rachel)",
    stage: "暂缓/流失",
    inquiryHoursAgo: 24 * 120,
    firstReplyHoursAgo: 24 * 119,
    lastContactHoursAgo: 24 * 70,
    nextAction: "大促节点再触达",
    amount: 30000,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】多次跟进未回复，进入长周期培育。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "其他/待定",
    followups: [
      {
        hoursAgo: 24 * 100,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】第二次跟进代理政策。",
        nextAction: "等待回复",
      },
      {
        hoursAgo: 24 * 70,
        method: "WhatsApp",
        direction: "outbound",
        summary: "【示例】第三次触达仍无回复。",
        nextAction: "转入 90 天培育",
      },
    ],
  },
  {
    orgName: "【示例数据】Anatolia University Hospital",
    contactName: "Sample Contact Deniz",
    title: "国际合作办公室",
    country: "土耳其",
    timezone: "Europe/Istanbul",
    email: "deniz.sample@example.syrebo.test",
    phone: "+00 0000 1011",
    customerType: "医院",
    grade: "D",
    source: "info@邮箱",
    products: ["Smart Lifting 动态减重步态系统"],
    owner: "国内公海",
    stage: "初步沟通",
    inquiryHoursAgo: 24 * 95,
    firstReplyHoursAgo: 24 * 94,
    lastContactHoursAgo: 24 * 80,
    nextAction: "国内公海长周期培育，活动节点再联系",
    amount: 150000,
    currency: "USD",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "仅限业务跟进",
    notes: "【示例数据】国内公海医院线索，默认不计销售个人逾期。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "欧盟 CE",
    followups: [
      {
        hoursAgo: 24 * 94,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】回复招标意向并索取科室需求。",
        nextAction: "等待科室反馈",
      },
    ],
  },
  {
    orgName: "【示例数据】Camille Laurent",
    contactName: "Sample Contact Camille",
    title: "个人用户",
    country: "法国",
    timezone: "Europe/Paris",
    email: "camille.sample@example.syrebo.test",
    phone: "+00 0000 1012",
    customerType: "个人患者",
    grade: "E",
    source: "Shopify独立站",
    products: ["SY-C10 康复手套"],
    owner: "汪佳怡 (Scarlett)",
    stage: "暂缓/流失",
    inquiryHoursAgo: 24 * 50,
    firstReplyHoursAgo: 24 * 49,
    lastContactHoursAgo: 24 * 45,
    nextAction: "已退订，停止跟进",
    amount: null,
    currency: "EUR",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "已退订",
    notes: "【示例数据】明确退订并归档，不计入逾期。",
    aFrequencyDays: null,
    aFocus: "",
    customRegion: "欧盟 CE",
    followups: [
      {
        hoursAgo: 24 * 45,
        method: "邮件",
        direction: "inbound",
        summary: "【示例】客户表示暂无需求并要求退订。",
        nextAction: "归档",
      },
    ],
  },
  {
    orgName: "【示例数据】Madrid Stroke Institute",
    contactName: "Sample Contact Lucia",
    title: "神经康复主任",
    country: "西班牙",
    timezone: "Europe/Madrid",
    email: "lucia.sample@example.syrebo.test",
    phone: "+00 0000 1013",
    customerType: "医院",
    grade: "A",
    source: "国际展会",
    products: ["上肢康复机器人", "SY-UH01 动态臂架"],
    owner: "孙楠飞 (Arthur)",
    stage: "产品培训",
    inquiryHoursAgo: 24 * 35,
    firstReplyHoursAgo: 24 * 34,
    lastContactHoursAgo: 24 * 6,
    nextAction: "确认第二轮培训名单",
    amount: 98000,
    currency: "EUR",
    repurchaseStatus: "首单未成交",
    repurchaseCount: 0,
    lastRepurchaseDaysAgo: null,
    marketingConsent: "仅限业务跟进",
    notes: "【示例数据】A 类医院，专属沟通频率 14 天，沟通重点为产品培训。",
    aFrequencyDays: 14,
    aFocus: "产品培训与科室认证材料",
    customRegion: "欧盟 CE",
    followups: [
      {
        hoursAgo: 24 * 20,
        method: "视频会议",
        direction: "outbound",
        summary: "【示例】完成首轮产品培训。",
        nextAction: "收集培训反馈",
      },
      {
        hoursAgo: 24 * 6,
        method: "邮件",
        direction: "inbound",
        summary: "【示例】科室反馈培训效果并询问认证资料。",
        nextAction: "发送认证清单",
      },
    ],
  },
  {
    orgName: "【示例数据】Andes Motion Partners",
    contactName: "Sample Contact Diego",
    title: "总经理",
    country: "墨西哥",
    timezone: "America/Mexico_City",
    email: "diego.sample@example.syrebo.test",
    phone: "+00 0000 1014",
    customerType: "专业代理",
    grade: "A",
    source: "老客转介绍",
    products: ["EasyWalk 助行外骨骼", "SY-HR08E"],
    owner: "刘利文 (Fiona)",
    stage: "已成交",
    inquiryHoursAgo: 24 * 160,
    firstReplyHoursAgo: 24 * 159,
    lastContactHoursAgo: 24 * 36,
    nextAction: "已成交超过 30 天未联系，安排维护回访",
    amount: 54000,
    currency: "USD",
    repurchaseStatus: "复购洽谈中",
    repurchaseCount: 1,
    lastRepurchaseDaysAgo: 90,
    marketingConsent: "允许营销触达",
    notes: "【示例数据】已成交客户超过 30 天未联系，同时处于复购洽谈。",
    aFrequencyDays: null,
    aFocus: "已成交维护与复购洽谈",
    customRegion: "美国 FDA",
    followups: [
      {
        hoursAgo: 24 * 90,
        method: "视频会议",
        direction: "outbound",
        summary: "【示例】完成首单交付复盘。",
        nextAction: "跟进复购意向",
      },
      {
        hoursAgo: 24 * 36,
        method: "邮件",
        direction: "outbound",
        summary: "【示例】发送复购方案后未再联系。",
        nextAction: "维护回访",
      },
    ],
  },
];

export function seedSampleData() {
  const db = getDb();
  const now = Date.now();
  const insertCustomer = db.prepare(`
    INSERT INTO customers (
      org_name, contact_name, title, country, timezone, email, phone, customer_type,
      grade, source, products_json, owner, stage, inquiry_at, first_reply_at, last_contact_at,
      next_followup_at, next_followup_manual, next_action, amount, currency, repurchase_status,
      repurchase_count, last_repurchase_at, marketing_consent, notes, a_frequency_days, a_focus,
      is_sample, created_at, updated_at
    ) VALUES (
      @orgName, @contactName, @title, @country, @timezone, @email, @phone, @customerType,
      @grade, @source, @productsJson, @owner, @stage, @inquiryAt, @firstReplyAt, @lastContactAt,
      @nextFollowupAt, 0, @nextAction, @amount, @currency, @repurchaseStatus,
      @repurchaseCount, @lastRepurchaseAt, @marketingConsent, @notes, @aFrequencyDays, @aFocus,
      1, @createdAt, @updatedAt
    )
  `);
  const insertFollowup = db.prepare(`
    INSERT INTO followups (customer_id, happened_at, method, direction, summary, next_action, created_by, created_at)
    VALUES (?, ?, ?, ?, ?, ?, '示例数据', ?)
  `);
  const field = db
    .prepare("SELECT id FROM custom_fields WHERE key = ?")
    .get("registration_region") as { id: number } | undefined;
  const insertCustom = db.prepare(`
    INSERT INTO customer_custom_values (customer_id, field_id, value_json)
    VALUES (?, ?, ?)
  `);

  const hoursAgo = (hours: number | null) =>
    hours == null ? null : new Date(now - hours * 3600_000).toISOString();

  const tx = db.transaction(() => {
    for (const sample of SAMPLES) {
      const inquiryAt = hoursAgo(sample.inquiryHoursAgo);
      const firstReplyAt = hoursAgo(sample.firstReplyHoursAgo);
      const lastContactAt = hoursAgo(sample.lastContactHoursAgo);
      const createdAt = inquiryAt || nowIso();
      const result = insertCustomer.run({
        ...sample,
        productsJson: JSON.stringify(sample.products),
        inquiryAt,
        firstReplyAt,
        lastContactAt,
        nextFollowupAt: null,
        lastRepurchaseAt:
          sample.lastRepurchaseDaysAgo == null
            ? null
            : addDays(new Date(now).toISOString(), -sample.lastRepurchaseDaysAgo),
        createdAt,
        updatedAt: nowIso(),
      });
      const id = Number(result.lastInsertRowid);
      for (const followup of sample.followups) {
        insertFollowup.run(
          id,
          hoursAgo(followup.hoursAgo),
          followup.method,
          followup.direction,
          followup.summary,
          followup.nextAction,
          nowIso(),
        );
      }
      if (field) {
        insertCustom.run(id, field.id, JSON.stringify(sample.customRegion));
      }
    }
  });
  tx();

  const rows = db
    .prepare(
      "SELECT id, grade, stage, a_frequency_days, last_contact_at, inquiry_at, next_followup_at, next_followup_manual FROM customers WHERE is_sample = 1",
    )
    .all() as Array<{
    id: number;
    grade: GradeCode;
    stage: string;
    a_frequency_days: number | null;
    last_contact_at: string | null;
    inquiry_at: string | null;
    next_followup_at: string | null;
    next_followup_manual: number;
  }>;
  const updateNext = db.prepare(
    "UPDATE customers SET next_followup_at = ? WHERE id = ?",
  );
  for (const row of rows) {
    const next = computeNextFollowup(
      {
        grade: row.grade,
        stage: row.stage,
        aFrequencyDays: row.a_frequency_days,
        lastContactAt: row.last_contact_at,
        inquiryAt: row.inquiry_at,
        nextFollowupAt: row.next_followup_at,
        nextFollowupManual: Boolean(row.next_followup_manual),
      },
      DEFAULT_GRADES,
    );
    updateNext.run(next, row.id);
  }
}

