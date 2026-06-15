/**
 * modules.config.ts — הגדרת המודולים התומכים בפרופיל (CRUD מבוסס-קונפיג).
 * כל ישות מוגדרת פעם אחת; ה-UID הגנרי וה-server actions עובדים לפי ההגדרה.
 */

export type ModFieldType = "text" | "textarea" | "bool" | "date" | "select";

export interface ModFieldDef {
  key: string;
  label: string;
  type: ModFieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
}

export type ModuleKind =
  | "contacts"
  | "integrations"
  | "modules"
  | "developments"
  | "issues"
  | "knowledge"
  | "kpis"
  | "meetings";

export interface ModEntityDef {
  kind: ModuleKind;
  title: string;
  addLabel: string;
  /** עמודות התצוגה והטופס */
  fields: ModFieldDef[];
}

export const ENTITIES: Record<ModuleKind, ModEntityDef> = {
  contacts: {
    kind: "contacts",
    title: "אנשי קשר ובעלי עניין",
    addLabel: "+ איש קשר",
    fields: [
      { key: "name", label: "שם", type: "text", required: true },
      { key: "role", label: "תפקיד", type: "text" },
      { key: "contact", label: "פרטי קשר", type: "text" },
      { key: "influenceNote", label: "השפעה / פוליטיקה ארגונית", type: "textarea" },
    ],
  },
  integrations: {
    kind: "integrations",
    title: "אינטגרציות חיצוניות",
    addLabel: "+ אינטגרציה",
    fields: [
      { key: "name", label: "שם", type: "text", required: true },
      { key: "type", label: "סוג", type: "text" },
      { key: "status", label: "סטטוס", type: "text" },
      { key: "testedInProd", label: "נבדק בפרודקשן", type: "bool" },
    ],
  },
  modules: {
    kind: "modules",
    title: "מודולים פעילים",
    addLabel: "+ מודול",
    fields: [
      { key: "label", label: "שם המודול", type: "text", required: true },
      { key: "active", label: "פעיל", type: "bool" },
    ],
  },
  developments: {
    kind: "developments",
    title: "פיתוחים ופערים",
    addLabel: "+ פיתוח",
    fields: [
      { key: "title", label: "כותרת", type: "text", required: true },
      { key: "status", label: "סטטוס", type: "text" },
      { key: "estimate", label: "הערכה", type: "text" },
      { key: "asanaUrl", label: "קישור Asana", type: "text" },
    ],
  },
  issues: {
    kind: "issues",
    title: "תקלות נפוצות ופתרונן",
    addLabel: "+ תקלה",
    fields: [
      { key: "description", label: "תיאור התקלה", type: "text", required: true },
      { key: "resolution", label: "פתרון", type: "textarea" },
      { key: "frequency", label: "תדירות", type: "text" },
    ],
  },
  knowledge: {
    kind: "knowledge",
    title: "מאגר ידע",
    addLabel: "+ פריט",
    fields: [
      {
        key: "type",
        label: "סוג",
        type: "select",
        required: true,
        options: [
          { value: "GUIDE", label: "מדריך" },
          { value: "RECORDING", label: "הקלטה" },
          { value: "FAQ", label: "שאלות נפוצות" },
          { value: "PAGE", label: "דף לקוח" },
        ],
      },
      { key: "title", label: "כותרת", type: "text", required: true },
      { key: "url", label: "קישור", type: "text" },
      { key: "status", label: "סטטוס", type: "text" },
    ],
  },
  kpis: {
    kind: "kpis",
    title: "מדדי הצלחה (KPIs)",
    addLabel: "+ מדד",
    fields: [
      { key: "name", label: "שם המדד", type: "text", required: true },
      { key: "target", label: "יעד", type: "text" },
      { key: "baseline", label: "בסיס", type: "text" },
      { key: "measuredValue", label: "ערך נמדד", type: "text" },
    ],
  },
  meetings: {
    kind: "meetings",
    title: "פגישות והקלטות",
    addLabel: "+ פגישה",
    fields: [
      { key: "type", label: "סוג", type: "text" },
      { key: "date", label: "תאריך", type: "date" },
      { key: "participants", label: "משתתפים", type: "text" },
      { key: "recordingUrl", label: "קישור הקלטה", type: "text" },
    ],
  },
};

export const ENTITY_ORDER: ModuleKind[] = [
  "contacts",
  "modules",
  "integrations",
  "developments",
  "issues",
  "knowledge",
  "kpis",
  "meetings",
];

export function isModuleKind(x: string): x is ModuleKind {
  return x in ENTITIES;
}
