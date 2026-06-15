/**
 * lifecycle.config.ts — מקור האמת היחיד של הנוהל.
 *
 * כאן מוגדרים: התפקידים, שלבי מחזור החיים (איחוד נוהל 1 + נוהל 2),
 * הצעדים בכל שלב (עם בעל אחריות), שערי המעבר בין שלבים,
 * וטמפלייט "מפת התהליכים ב-TB" (הטמפלייט המחודד).
 *
 * שינוי/חידוד של הנוהל נעשה כאן בלבד — ה-DB שומר רק את המצב הפרטני לכל לקוח.
 */

export const ROLES = [
  "PM",
  "PRODUCT",
  "DEV",
  "QA",
  "SUPPORT",
  "CSM",
  "MANAGEMENT",
] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  PM: "מנהל/ת פרויקט",
  PRODUCT: "מוצר",
  DEV: "פיתוח",
  QA: "QA",
  SUPPORT: "תמיכה",
  CSM: "CSM / מחלקת לקוחות",
  MANAGEMENT: "הנהלה",
};

export type StepStatusValue = "pending" | "in_progress" | "done" | "na";

export interface StepDef {
  key: string;
  title: string;
  ownerRole: Role;
  required?: boolean;
  note?: string;
  /** מפנה למודול אחר בפרופיל (לדוגמה מפת התהליכים) במקום צ'קבוקס פשוט */
  linksTo?: "processmap" | "golive" | "contacts" | "developments" | "kpis" | "knowledge" | "issues";
}

export type GateCustomCheck = "goliveReady" | "threeMonthsSinceGoLive" | "handoverSignoff";

export interface GateDef {
  /** התפקידים שמורשים לאשר את המעבר */
  approverRoles: Role[];
  label: string;
  /** תנאים מיוחדים מעבר לסיום הצעדים הנדרשים */
  customChecks?: GateCustomCheck[];
}

export interface StageDef {
  key: string;
  index: number;
  title: string;
  subtitle?: string;
  /** מאיזה נוהל מקור הגיע השלב — לשקיפות */
  source: "procedure1" | "bridge" | "procedure2";
  steps: StepDef[];
  /** שער המעבר לשלב הבא. שלב סופי (support) ללא gate. */
  gate?: GateDef;
}

export const STAGES: StageDef[] = [
  {
    key: "prep",
    index: 0,
    title: "הכנה והגדרת הפרויקט",
    subtitle: "נוהל 1 · שלב 1",
    source: "procedure1",
    steps: [
      { key: "prep.goals", title: "הגדרת מטרות ויעדים ומה הלקוח מצפה להשיג", ownerRole: "PM", required: true },
      { key: "prep.kpis", title: "הגדרת מדדי הצלחה (KPIs)", ownerRole: "PM", required: true, linksTo: "kpis" },
      { key: "prep.understand", title: "הבנה מעמיקה של תהליכי העבודה של הלקוח", ownerRole: "PM", required: true },
      { key: "prep.db", title: "יצירת DB ייעודי ללקוח סיטונאי", ownerRole: "DEV", required: true },
      { key: "prep.processmap", title: "מיפוי התהליכים שהלקוח ישתמש בהם ב-TB", ownerRole: "PM", required: true, linksTo: "processmap", note: "מתבצע במודול מפת התהליכים — ממשיך להתעדכן עד העלייה לאוויר" },
      { key: "prep.gaps", title: "זיהוי ומיפוי פערים מול הצרכים של הלקוח", ownerRole: "PRODUCT", required: true },
      { key: "prep.devlist", title: "רשימת כל הפיתוחים הנדרשים + הערכות", ownerRole: "DEV", required: true, linksTo: "developments" },
      { key: "prep.roles", title: "הגדרת בעלי תפקידים ואחריות (תקלות / פיתוחים / תמיכה)", ownerRole: "PM", required: true, linksTo: "contacts" },
      { key: "prep.alignment", title: "פגישת יישור קו עם הפורום הרוחבי (פיתוח, מוצר, לקוחות)", ownerRole: "PM", required: true },
      { key: "prep.risks", title: "זיהוי מוקדם של סיכונים (תהליכים חדשים, QA חסר, תיעוד)", ownerRole: "PM" },
      { key: "prep.clientApproval", title: "אישור פורמלי של הלקוח לתוכנית העבודה", ownerRole: "PM", required: true },
    ],
    gate: {
      approverRoles: ["PM"],
      label: "כל סעיפי ההכנה הושלמו ואושרו על ידי מנהל הפרויקט",
    },
  },
  {
    key: "dev",
    index: 1,
    title: "פיתוח, בדיקות ותיעדוף",
    subtitle: "נוהל 1 · שלב 2",
    source: "procedure1",
    steps: [
      { key: "dev.asana", title: "תיעדוף וניהול הפיתוחים/הפערים ב-Asana", ownerRole: "PM", required: true, linksTo: "developments" },
      { key: "dev.weekly", title: "פגישת סטטוס שבועית ושליחת סיכום לכל הגורמים", ownerRole: "PM" },
      { key: "dev.functional", title: "בדיקות פונקציונליות ומערכתיות לכל תהליכי העבודה הקריטיים", ownerRole: "QA", required: true },
      { key: "dev.realenv", title: "בדיקות בסביבת לקוח אמיתית (במידת האפשר)", ownerRole: "QA" },
      { key: "dev.uat", title: "שלב UAT — בדיקות קבלה עם משתמשי הלקוח", ownerRole: "QA", required: true },
    ],
    gate: {
      approverRoles: ["PM", "QA"],
      label: "כל הפיתוחים הושלמו, בדיקות QA ו-UAT עברו בהצלחה",
    },
  },
  {
    key: "training",
    index: 2,
    title: "הדרכות והטמעה",
    subtitle: "נוהל 1 · שלב 3",
    source: "procedure1",
    steps: [
      { key: "training.custom", title: "הכנת והעברת הדרכות מותאמות אישית (לפי תפקידים)", ownerRole: "PRODUCT", required: true },
      { key: "training.materials", title: "מסירת חומרי הדרכה ללקוח (מדריך/PDF, סרטונים, FAQ)", ownerRole: "PRODUCT", required: true, linksTo: "knowledge" },
    ],
    gate: {
      approverRoles: ["PM"],
      label: "ההדרכות הועברו וחומרי ההדרכה נמסרו ללקוח",
    },
  },
  {
    key: "golive",
    index: 3,
    title: "עלייה לאוויר",
    subtitle: "נוהל 1 · שלב 4",
    source: "procedure1",
    steps: [
      { key: "golive.readiness", title: "ישיבת סטטוס לקראת העלייה — צ'קליסט Go-Live ירוק", ownerRole: "PM", required: true, linksTo: "golive", note: "כל הסעיפים הנדרשים בצ'קליסט המוכנות חייבים להיות מאושרים" },
      { key: "golive.contacts", title: "הגדרה ברורה — אל מי לפנות בכל נושא (תקלות/פיתוחים/שאלות)", ownerRole: "PM", required: true },
      { key: "golive.qc", title: "בקרת איכות ברגע האמת + מעקב צמוד בשבועות הראשונים", ownerRole: "DEV", required: true },
    ],
    gate: {
      approverRoles: ["PM"],
      label: "המערכת עלתה לאוויר בהצלחה וצ'קליסט המוכנות הושלם",
      customChecks: ["goliveReady"],
    },
  },
  {
    key: "stabilization",
    index: 4,
    title: "מעקב ושיפור לאחר העלייה",
    subtitle: "נוהל 1 · שלב 5",
    source: "procedure1",
    steps: [
      { key: "stab.week2", title: "נקודת מעקב ראשונה — שיחת משוב שבועיים אחרי העלייה", ownerRole: "PM", required: true },
      { key: "stab.day60", title: "נקודת מעקב שנייה — סקירת סטטוס מלאה 60 יום", ownerRole: "PM", required: true },
      { key: "stab.kpis", title: "התייחסות למדדי ההצלחה שהוגדרו בתחילת הפרויקט", ownerRole: "PM", required: true, linksTo: "kpis" },
      { key: "stab.closure", title: "פגישת סגירה רשמית עם הלקוח + אשרור למי לפנות לתמיכה", ownerRole: "PM", required: true },
    ],
    gate: {
      approverRoles: ["PM"],
      label: "תנאי הכניסה למעבר לתמיכה: עברו ≥3 חודשים מהעלייה, הלקוח עובד עצמאית, אין עבודה פתוחה חוסמת",
      customChecks: ["threeMonthsSinceGoLive"],
    },
  },
  {
    key: "handover",
    index: 5,
    title: "מעבר לתמיכה",
    subtitle: "נוהל 2 · גשר בין הצוותים",
    source: "procedure2",
    steps: [
      { key: "ho.doc", title: "תיעוד מלא לצוות התמיכה (תהליכי עבודה ייחודיים)", ownerRole: "PM", required: true, note: "מתמלא אוטומטית ממפת התהליכים שמולאה בנוהל 1" },
      { key: "ho.modules", title: "אישור המודולים הפעילים", ownerRole: "PM", required: true },
      { key: "ho.integrations", title: "אישור האינטגרציות החיצוניות (ERP/CRM/בנקים)", ownerRole: "PM", required: true },
      { key: "ho.issues", title: "תקלות נפוצות ופתרונן מתועדים", ownerRole: "SUPPORT", required: true, linksTo: "issues" },
      { key: "ho.contacts", title: "מיפוי אנשי קשר ובעלי עניין (כולל פוליטיקה ארגונית)", ownerRole: "PM", required: true, linksTo: "contacts" },
      { key: "ho.meeting", title: "פגישת מעבר התקיימה + הוקלטה (תהליכים, תרחישים אמיתיים, שו\"ת)", ownerRole: "SUPPORT", required: true },
      { key: "ho.kb", title: "דף לקוח במאגר הידע נוצר + ההקלטה הועלתה עם גישה לצוות", ownerRole: "SUPPORT", required: true, linksTo: "knowledge" },
      { key: "ho.kpis", title: "הוגדרו KPIs להצלחת המעבר (פניות חוזרות, זמן תגובה)", ownerRole: "SUPPORT", linksTo: "kpis" },
    ],
    gate: {
      approverRoles: ["PM", "SUPPORT"],
      label: "חתימת מעבר רשמית — מנהל הפרויקט ומנהל התמיכה אישרו",
      customChecks: ["handoverSignoff"],
    },
  },
  {
    key: "support",
    index: 6,
    title: "תמיכה שוטפת",
    subtitle: "נוהל 2 · הלקוח באחריות התמיכה",
    source: "procedure2",
    steps: [
      { key: "support.live", title: "הלקוח בתמיכה שוטפת — הפרופיל זמין לכל מחלקות התמיכה", ownerRole: "SUPPORT" },
    ],
    // שלב סופי — אין gate
  },
];

/* ───────────────────────── מפת התהליכים (Process Map) ───────────────────────── */

export type FieldType = "text" | "textarea" | "yesno" | "select" | "multiselect";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  ownerRole: Role;
  required?: boolean;
  options?: FieldOption[];
  note?: string;
  placeholder?: string;
}

export interface FieldGroup {
  key: string;
  title: string;
  fields: FieldDef[];
}

const YESNO: FieldOption[] = [
  { value: "yes", label: "כן" },
  { value: "no", label: "לא" },
];

export const PROCESS_MAP: FieldGroup[] = [
  {
    key: "products",
    title: "מוצרים וערוצי מכירה",
    fields: [
      { key: "productTypes", label: "סוגי המוצרים הנמכרים", type: "textarea", ownerRole: "PM", required: true, placeholder: "חבילות, טיסות, מלונות, טיולים מאורגנים, שייטים…" },
      { key: "salesChannels", label: "ערוצי מכירה פעילים בעלייה לאוויר", type: "textarea", ownerRole: "PM", required: true, placeholder: "ישיר, מערכות הפצה, סוכנויות B2B, B2C" },
      { key: "b2c", label: "ערוץ B2C", type: "select", ownerRole: "PM", options: [
        { value: "now", label: "בהיקף העלייה הנוכחי" },
        { value: "future", label: "שלב עתידי" },
        { value: "no", label: "לא" },
      ], note: "אם כן — נדרשת תמיכה במובייל?" },
      { key: "groups", label: "האם עוסקים בקבוצות?", type: "yesno", ownerRole: "PM", options: YESNO, note: "אם כן — לאשר שמודול הקבוצות מוגדר" },
      { key: "quotation", label: "שימוש במודול הצעת מחיר?", type: "yesno", ownerRole: "PM", options: YESNO },
    ],
  },
  {
    key: "gds",
    title: "GDS",
    fields: [
      { key: "gds", label: "ספק/י GDS", type: "select", ownerRole: "PM", required: true, options: [
        { value: "amadeus", label: "Amadeus בלבד" },
        { value: "sabre", label: "Sabre בלבד" },
        { value: "both", label: "שניהם" },
        { value: "none", label: "ללא" },
      ] },
    ],
  },
  {
    key: "distribution",
    title: "מערכות הפצה",
    fields: [
      { key: "distribution", label: "חיבורי מערכות הפצה", type: "multiselect", ownerRole: "PM", options: [
        { value: "alp", label: "ALP" },
        { value: "sabreLds", label: "Sabre LDS" },
      ] },
    ],
  },
  {
    key: "flights",
    title: "טיסות",
    fields: [
      { key: "airlines", label: "מאילו חברות תעופה רוכשים מקומות", type: "textarea", ownerRole: "PM", required: true, placeholder: "רשימת חברות / מפעילים" },
      { key: "reportingFormats", label: "פורמטי דיווח נדרשים לכל חברה", type: "textarea", ownerRole: "PM", placeholder: "BSP, דוחות ישירים, פורמטים…" },
      { key: "baggage", label: "מכירת מזוודות?", type: "yesno", ownerRole: "PM", options: YESNO },
      { key: "seatSelection", label: "בחירת מושבים?", type: "yesno", ownerRole: "PM", options: YESNO },
    ],
  },
  {
    key: "pricing",
    title: "תמחור ועסקאות",
    fields: [
      { key: "pricelistType", label: "סוג המחירון", type: "text", ownerRole: "PM", placeholder: "תיאור סוג המחירון" },
      { key: "allocations", label: "מחירון עם אלוקציות?", type: "yesno", ownerRole: "PM", options: YESNO },
      { key: "specialDealsScope", label: "היקף Special Deals", type: "multiselect", ownerRole: "PM", options: [
        { value: "flights", label: "טיסות" },
        { value: "hotels", label: "מלונות" },
        { value: "other", label: "אחר" },
      ] },
    ],
  },
  {
    key: "payment",
    title: "תשלום וסליקה",
    fields: [
      { key: "payByLink", label: "Pay by link בשימוש?", type: "yesno", ownerRole: "PM", required: true, options: YESNO },
      { key: "clearingCapabilities", label: "יכולות ממשק הסליקה הנדרשות", type: "multiselect", ownerRole: "PM", options: [
        { value: "frameCapture", label: "תפיסת מסגרת" },
        { value: "getToken", label: "Get Token" },
        { value: "autoReconciliation", label: "התאמות אוטומטיות" },
      ] },
    ],
  },
  {
    key: "finance",
    title: "כספים וחשבונאות",
    fields: [
      { key: "settlement", label: "תהליכי התחשבנות", type: "multiselect", ownerRole: "PM", required: true, options: [
        { value: "bsp", label: "BSP" },
        { value: "b2b", label: "התחשבנות לקוחות עסקיים" },
        { value: "supplierAuto", label: "התחשבנות ספקים אוטומטית" },
      ] },
      { key: "journalEntryMethod", label: "שיטת פקודות היומן", type: "text", ownerRole: "PM", required: true, placeholder: "באיזה תהליך פקודות יומן יעבדו?" },
      { key: "accountingIntegration", label: "אינטגרציית הנהלת חשבונות", type: "text", ownerRole: "DEV", placeholder: "לדוגמה: חשבשבת" },
      { key: "bspReporting", label: "דיווח BSP נדרש?", type: "yesno", ownerRole: "PM", options: YESNO },
    ],
  },
  {
    key: "integrations",
    title: "אינטגרציות חיצוניות",
    fields: [
      { key: "integrationsList", label: "כל האינטגרציות החיצוניות", type: "textarea", ownerRole: "DEV", required: true, placeholder: "ALP, CreditGuard, חשבשבת, שערי תשלום…" },
      { key: "integrationsTested", label: "כל האינטגרציות נבדקו בפרודקשן?", type: "yesno", ownerRole: "DEV", options: YESNO },
    ],
  },
  {
    key: "reports",
    title: "דוחות",
    fields: [
      { key: "hasAllReports", label: "ללקוח יש את כל הדוחות שהוא צריך?", type: "yesno", ownerRole: "PM", required: true, options: YESNO },
      { key: "reportGaps", label: "דוחות חסרים / ממתינים", type: "textarea", ownerRole: "PM", placeholder: "פירוט פערים בדוחות" },
    ],
  },
];

/* ───────────────────────── עזרי גישה ───────────────────────── */

export function getStage(key: string): StageDef | undefined {
  return STAGES.find((s) => s.key === key);
}

export function nextStage(key: string): StageDef | undefined {
  const s = getStage(key);
  if (!s) return undefined;
  return STAGES.find((x) => x.index === s.index + 1);
}

export function allSteps(): StepDef[] {
  return STAGES.flatMap((s) => s.steps);
}

export function findStep(stepKey: string): StepDef | undefined {
  return allSteps().find((s) => s.key === stepKey);
}

export function stageOfStep(stepKey: string): StageDef | undefined {
  return STAGES.find((s) => s.steps.some((st) => st.key === stepKey));
}

export function allFields(): FieldDef[] {
  return PROCESS_MAP.flatMap((g) => g.fields);
}

export function findField(key: string): FieldDef | undefined {
  return allFields().find((f) => f.key === key);
}
