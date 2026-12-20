export type GradeCode = "A" | "B" | "C" | "D" | "E";

export type CustomFieldType =
  | "text"
  | "number"
  | "date"
  | "select"
  | "multiselect"
  | "boolean";

export type DictCategory =
  | "source"
  | "type"
  | "stage"
  | "product"
  | "owner"
  | "followup_method"
  | "currency"
  | "repurchase"
  | "consent"
  | "country";

export type GradeRule = {
  code: GradeCode;
  name: string;
  description: string;
  defaultDays: number;
  wonDays: number | null;
  color: string;
  sortOrder: number;
};

export type ReminderRules = {
  firstReplyHours: number;
  approachingHours: number;
  secondFollowupDays: number;
  wonContactDays: number;
  publicSeaCountsOverdue: boolean;
  unknownOwnerDefault: string;
};

export type DictItem = {
  id: number;
  category: DictCategory;
  value: string;
  label: string;
  sortOrder: number;
  active: boolean;
};

export type CustomField = {
  id: number;
  key: string;
  label: string;
  fieldType: CustomFieldType;
  options: string[];
  required: boolean;
  showInList: boolean;
  active: boolean;
  sortOrder: number;
};

export type Followup = {
  id: number;
  customerId: number;
  happenedAt: string;
  method: string;
  direction: "outbound" | "inbound";
  summary: string;
  nextAction: string;
  createdBy: string;
  createdAt: string;
};

export type CustomerRecord = {
  id: number;
  orgName: string;
  contactName: string;
  title: string;
  country: string;
  timezone: string;
  email: string;
  phone: string;
  customerType: string;
  grade: GradeCode;
  source: string;
  products: string[];
  owner: string;
  stage: string;
  inquiryAt: string | null;
  firstReplyAt: string | null;
  lastContactAt: string | null;
  nextFollowupAt: string | null;
  nextFollowupManual: boolean;
  nextAction: string;
  amount: number | null;
  currency: string;
  repurchaseStatus: string;
  repurchaseCount: number;
  lastRepurchaseAt: string | null;
  marketingConsent: string;
  notes: string;
  aFrequencyDays: number | null;
  aFocus: string;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  customValues: Record<string, unknown>;
};

export type Reply48Status = "none" | "pending" | "approaching" | "overdue" | "done";

export type CustomerComputed = CustomerRecord & {
  frequencyDays: number;
  reply48Status: Reply48Status;
  reply48Label: string;
  reply48HoursLeft: number | null;
  overdue: boolean;
  overdueDays: number;
  needsSecondFollowup: boolean;
  wonMaintenanceDue: boolean;
  aClassTodo: boolean;
  dueSoon: boolean;
  lastDirection: "outbound" | "inbound" | null;
  publicSea: boolean;
};

export type CustomerInput = Partial<
  Omit<CustomerRecord, "id" | "createdAt" | "updatedAt" | "customValues">
> & {
  customValues?: Record<string, unknown>;
};

export type AlertSummary = {
  pending48: number;
  overdue48: number;
  overdueFollowup: number;
  aClassTodo: number;
  secondFollowup: number;
  wonMaintenance: number;
};

export type SettingsPayload = {
  grades: GradeRule[];
  reminders: ReminderRules;
  dictionaries: DictItem[];
  customFields: CustomField[];
  sampleCount: number;
  customerCount: number;
};
