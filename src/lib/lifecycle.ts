/**
 * lifecycle.ts — לוגיקת הליבה הטהורה (ללא DB).
 * נבדקת ב-Unit tests: שערי מעבר, מוכנות מפת התהליכים, חישוב התקדמות, והרשאות אישור.
 */
import {
  STAGES,
  PROCESS_MAP,
  getStage,
  nextStage,
  allFields,
  type StageDef,
  type StepStatusValue,
  type Role,
  type FieldDef,
} from "./lifecycle.config";

export type EntryStatus = "pending" | "confirmed" | "na";

/** מצב לקוח שמוזרם פנימה לחישובי השערים (נבנה מה-DB בשכבה העליונה) */
export interface LifecycleContext {
  /** סטטוס לכל stepKey */
  stepStatus: Record<string, StepStatusValue>;
  /** ערכי מפת התהליכים: fieldKey -> { value, status } */
  processMap: Record<string, { value: string | null; status: EntryStatus }>;
  /** מספר ימים מאז העלייה לאוויר (null אם לא הוגדר/עדיין לא עלה) */
  daysSinceGoLive: number | null;
  /** האם בוצעה חתימת מעבר ע"י שני הגורמים (PM + תמיכה) */
  handoverSignedOff?: boolean;
}

export const THREE_MONTHS_DAYS = 90;

/** האם צעד נחשב "סגור" לצורך שער (done או na) */
export function isStepClosed(v: StepStatusValue | undefined): boolean {
  return v === "done" || v === "na";
}

/** מוכנות מפת התהליכים — נחשבת על השדות ה-required */
export function processMapReadiness(
  processMap: LifecycleContext["processMap"],
): { totalRequired: number; confirmedRequired: number; pct: number; level: "red" | "amber" | "green"; missing: FieldDef[] } {
  const required = allFields().filter((f) => f.required);
  const missing: FieldDef[] = [];
  let confirmed = 0;
  for (const f of required) {
    const entry = processMap[f.key];
    if (entry && entry.status === "confirmed") confirmed++;
    else missing.push(f);
  }
  const total = required.length;
  const pct = total ? Math.round((confirmed / total) * 100) : 100;
  const level = pct >= 100 ? "green" : pct >= 60 ? "amber" : "red";
  return { totalRequired: total, confirmedRequired: confirmed, pct, level, missing };
}

/** האם הצ'קליסט Go-Live ירוק (כל ה-required במפת התהליכים מאושרים) */
export function isGoLiveReady(ctx: LifecycleContext): boolean {
  return processMapReadiness(ctx.processMap).level === "green";
}

/** בדיקת תנאי מיוחד בשער */
function evalCustomCheck(check: string, ctx: LifecycleContext): { ok: boolean; reason: string } {
  switch (check) {
    case "goliveReady":
      return { ok: isGoLiveReady(ctx), reason: "צ'קליסט המוכנות (Go-Live) חייב להיות ירוק — כל השדות הנדרשים במפת התהליכים מאושרים" };
    case "threeMonthsSinceGoLive": {
      const ok = ctx.daysSinceGoLive != null && ctx.daysSinceGoLive >= THREE_MONTHS_DAYS;
      return { ok, reason: `נדרשים לפחות ${THREE_MONTHS_DAYS} ימים מאז העלייה לאוויר (כעת: ${ctx.daysSinceGoLive ?? "לא הוגדר"})` };
    }
    case "handoverSignoff":
      return { ok: !!ctx.handoverSignedOff, reason: "נדרשת חתימת מעבר של מנהל הפרויקט ומנהל התמיכה" };
    default:
      return { ok: true, reason: "" };
  }
}

export interface GateEvaluation {
  open: boolean;
  blockingSteps: { key: string; title: string }[];
  failedChecks: string[];
  reasons: string[];
}

/** האם שער המעבר לשלב הבא פתוח, ולמה לא */
export function evaluateGate(stageKey: string, ctx: LifecycleContext): GateEvaluation {
  const stage = getStage(stageKey);
  const reasons: string[] = [];
  const blockingSteps: { key: string; title: string }[] = [];
  const failedChecks: string[] = [];

  if (!stage || !stage.gate) {
    return { open: false, blockingSteps, failedChecks, reasons: ["אין שער מעבר לשלב זה (שלב סופי)"] };
  }

  for (const step of stage.steps) {
    if (step.required && !isStepClosed(ctx.stepStatus[step.key])) {
      blockingSteps.push({ key: step.key, title: step.title });
    }
  }
  for (const check of stage.gate.customChecks ?? []) {
    const r = evalCustomCheck(check, ctx);
    if (!r.ok) {
      failedChecks.push(check);
      reasons.push(r.reason);
    }
  }
  if (blockingSteps.length) {
    reasons.unshift(`${blockingSteps.length} צעדים נדרשים טרם הושלמו`);
  }

  return { open: blockingSteps.length === 0 && failedChecks.length === 0, blockingSteps, failedChecks, reasons };
}

/** האם לתפקיד נתון מותר לאשר את שער השלב */
export function canApproveGate(stageKey: string, role: Role): boolean {
  const stage = getStage(stageKey);
  if (!stage?.gate) return false;
  return stage.gate.approverRoles.includes(role);
}

/** האם תפקיד מורשה לעדכן צעד: מנהל פרויקט תמיד, או בעל האחריות על הצעד */
export function canEditStep(role: Role, ownerRole: Role): boolean {
  return role === "PM" || role === ownerRole;
}

/** התקדמות שלב בודד (כמה צעדים נסגרו) */
export function stageProgress(
  stage: StageDef,
  stepStatus: Record<string, StepStatusValue>,
): { total: number; done: number; pct: number } {
  const total = stage.steps.length;
  const done = stage.steps.filter((s) => isStepClosed(stepStatus[s.key])).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

/** התקדמות מחזור החיים כולו */
export function overallProgress(
  stepStatus: Record<string, StepStatusValue>,
): { total: number; done: number; pct: number } {
  const all = STAGES.flatMap((s) => s.steps);
  const total = all.length;
  const done = all.filter((s) => isStepClosed(stepStatus[s.key])).length;
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

/**
 * החיבור בין נוהל 1 לנוהל 2: בניית "מסמך המעבר" אוטומטית ממפת התהליכים שמולאה לאורך הדרך.
 * לא מקלידים מחדש — מציגים את אותו הפרופיל, מעובה.
 */
export function buildHandoverDoc(
  ctx: LifecycleContext,
): { sections: { title: string; items: { label: string; value: string; status: EntryStatus }[] }[] } {
  const sections = PROCESS_MAP.map((group) => ({
    title: group.title,
    items: group.fields.map((f) => {
      const entry = ctx.processMap[f.key];
      return {
        label: f.label,
        value: displayValue(f, entry?.value ?? null),
        status: entry?.status ?? ("pending" as EntryStatus),
      };
    }),
  }));
  return { sections };
}

/** המרת ערך גולמי לטקסט קריא לפי סוג השדה */
export function displayValue(field: FieldDef, raw: string | null): string {
  if (raw == null || raw === "") return "—";
  if (field.type === "multiselect") {
    let values: string[] = [];
    try {
      values = JSON.parse(raw);
    } catch {
      values = raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return values.map((v) => field.options?.find((o) => o.value === v)?.label ?? v).join(", ") || "—";
  }
  if (field.type === "select" || field.type === "yesno") {
    return field.options?.find((o) => o.value === raw)?.label ?? raw;
  }
  return raw;
}

/** ולידציה של מבנה הקונפיג עצמו — נבדק ב-tests כדי למנוע טעויות נוהל */
export function validateConfig(): string[] {
  const errors: string[] = [];
  const stepKeys = new Set<string>();
  STAGES.forEach((stage, i) => {
    if (stage.index !== i) errors.push(`index לא תקין לשלב ${stage.key}: ${stage.index} (צפוי ${i})`);
    if (stage.steps.length === 0) errors.push(`לשלב ${stage.key} אין צעדים`);
    for (const step of stage.steps) {
      if (stepKeys.has(step.key)) errors.push(`מפתח צעד כפול: ${step.key}`);
      stepKeys.add(step.key);
      if (!step.key.startsWith(stageStepPrefix(stage.key))) {
        // אזהרה רכה בלבד — לא חוסם, אבל עוזר לעקביות
      }
    }
    if (stage.gate) {
      if (stage.gate.approverRoles.length === 0) errors.push(`לשער של ${stage.key} אין מאשרים`);
    }
  });
  // כל שלב חוץ מהאחרון חייב gate
  STAGES.forEach((stage) => {
    const isLast = stage.index === STAGES.length - 1;
    if (!isLast && !stage.gate) errors.push(`לשלב ${stage.key} חסר gate`);
    if (isLast && stage.gate) errors.push(`לשלב הסופי ${stage.key} לא אמור להיות gate`);
  });
  // מפתחות שדה ייחודיים
  const fieldKeys = new Set<string>();
  for (const f of allFields()) {
    if (fieldKeys.has(f.key)) errors.push(`מפתח שדה כפול: ${f.key}`);
    fieldKeys.add(f.key);
    if ((f.type === "select" || f.type === "multiselect" || f.type === "yesno") && (!f.options || f.options.length === 0)) {
      errors.push(`לשדה ${f.key} מסוג ${f.type} חסרות אפשרויות`);
    }
  }
  return errors;
}

function stageStepPrefix(stageKey: string): string {
  // prep -> "prep.", stabilization -> "stab.", handover -> "ho." (לא נאכף קשיח)
  return stageKey;
}

export { nextStage, getStage };
