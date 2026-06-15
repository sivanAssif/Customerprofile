import { describe, it, expect } from "vitest";
import {
  STAGES,
  ROLES,
  getStage,
  nextStage,
  type StepStatusValue,
} from "./lifecycle.config";
import {
  validateConfig,
  evaluateGate,
  canApproveGate,
  canEditStep,
  processMapReadiness,
  isGoLiveReady,
  stageProgress,
  overallProgress,
  buildHandoverDoc,
  displayValue,
  THREE_MONTHS_DAYS,
  type LifecycleContext,
} from "./lifecycle";
import { findField } from "./lifecycle.config";

function emptyCtx(over: Partial<LifecycleContext> = {}): LifecycleContext {
  return { stepStatus: {}, processMap: {}, daysSinceGoLive: null, ...over };
}

/** עוזר: מסמן את כל הצעדים הנדרשים של שלב כ-done */
function closeRequiredSteps(stageKey: string): Record<string, StepStatusValue> {
  const stage = getStage(stageKey)!;
  const map: Record<string, StepStatusValue> = {};
  for (const s of stage.steps) if (s.required) map[s.key] = "done";
  return map;
}

/** עוזר: ממלא את כל שדות ה-required במפת התהליכים כמאושרים */
function confirmAllRequiredFields(): LifecycleContext["processMap"] {
  const pm: LifecycleContext["processMap"] = {};
  for (const g of PROCESS_MAP_GROUPS) for (const f of g.fields) if (f.required) pm[f.key] = { value: "x", status: "confirmed" };
  return pm;
}
import { PROCESS_MAP as PROCESS_MAP_GROUPS } from "./lifecycle.config";

describe("validateConfig — שלמות מבנה הנוהל", () => {
  it("הקונפיג תקין ללא שגיאות", () => {
    expect(validateConfig()).toEqual([]);
  });
  it("7 שלבים בסדר עוקב", () => {
    expect(STAGES.map((s) => s.key)).toEqual([
      "prep", "dev", "training", "golive", "stabilization", "handover", "support",
    ]);
  });
  it("רק לשלב האחרון אין gate", () => {
    const withoutGate = STAGES.filter((s) => !s.gate).map((s) => s.key);
    expect(withoutGate).toEqual(["support"]);
  });
});

describe("evaluateGate — שערי מעבר", () => {
  it("שער ההכנה סגור כשאין צעדים סגורים", () => {
    const res = evaluateGate("prep", emptyCtx());
    expect(res.open).toBe(false);
    expect(res.blockingSteps.length).toBeGreaterThan(0);
  });

  it("שער ההכנה נפתח כשכל הצעדים הנדרשים סגורים", () => {
    const res = evaluateGate("prep", emptyCtx({ stepStatus: closeRequiredSteps("prep") }));
    expect(res.open).toBe(true);
    expect(res.blockingSteps).toEqual([]);
  });

  it("צעד שסומן na נחשב סגור", () => {
    const stage = getStage("prep")!;
    const map: Record<string, StepStatusValue> = {};
    for (const s of stage.steps) if (s.required) map[s.key] = "na";
    expect(evaluateGate("prep", emptyCtx({ stepStatus: map })).open).toBe(true);
  });

  it("שער golive דורש גם צ'קליסט מוכנות ירוק (customCheck)", () => {
    // כל הצעדים סגורים אך מפת התהליכים ריקה -> השער עדיין סגור
    const res = evaluateGate("golive", emptyCtx({ stepStatus: closeRequiredSteps("golive") }));
    expect(res.open).toBe(false);
    expect(res.failedChecks).toContain("goliveReady");

    // עכשיו עם מפת תהליכים מלאה
    const res2 = evaluateGate(
      "golive",
      emptyCtx({ stepStatus: closeRequiredSteps("golive"), processMap: confirmAllRequiredFields() }),
    );
    expect(res2.open).toBe(true);
  });

  it("שער stabilization דורש ≥3 חודשים מהעלייה לאוויר", () => {
    const steps = closeRequiredSteps("stabilization");
    const tooEarly = evaluateGate("stabilization", emptyCtx({ stepStatus: steps, daysSinceGoLive: 30 }));
    expect(tooEarly.open).toBe(false);
    expect(tooEarly.failedChecks).toContain("threeMonthsSinceGoLive");

    const ready = evaluateGate("stabilization", emptyCtx({ stepStatus: steps, daysSinceGoLive: THREE_MONTHS_DAYS }));
    expect(ready.open).toBe(true);
  });

  it("שער handover דורש חתימת שני הגורמים", () => {
    const steps = closeRequiredSteps("handover");
    const notSigned = evaluateGate("handover", emptyCtx({ stepStatus: steps }));
    expect(notSigned.open).toBe(false);

    const signed = evaluateGate("handover", emptyCtx({ stepStatus: steps, handoverSignedOff: true }));
    expect(signed.open).toBe(true);
  });

  it("שלב סופי (support) — אין שער", () => {
    expect(evaluateGate("support", emptyCtx()).open).toBe(false);
  });
});

describe("canApproveGate — הרשאות מבוססות תפקיד", () => {
  it("PM יכול לאשר את שער ההכנה", () => {
    expect(canApproveGate("prep", "PM")).toBe(true);
  });
  it("DEV לא יכול לאשר את שער ההכנה (negative)", () => {
    expect(canApproveGate("prep", "DEV")).toBe(false);
  });
  it("שער המעבר לתמיכה דורש PM או SUPPORT, לא QA", () => {
    expect(canApproveGate("handover", "SUPPORT")).toBe(true);
    expect(canApproveGate("handover", "PM")).toBe(true);
    expect(canApproveGate("handover", "QA")).toBe(false);
  });
  it("כל התפקידים מוגדרים", () => {
    expect(ROLES).toContain("SUPPORT");
    expect(ROLES.length).toBe(7);
  });
});

describe("canEditStep — הרשאת עריכת צעד", () => {
  it("מנהל פרויקט יכול לערוך כל צעד", () => {
    expect(canEditStep("PM", "QA")).toBe(true);
    expect(canEditStep("PM", "DEV")).toBe(true);
  });
  it("בעל האחריות יכול לערוך את הצעד שלו", () => {
    expect(canEditStep("QA", "QA")).toBe(true);
  });
  it("תפקיד אחר אינו יכול (negative)", () => {
    expect(canEditStep("DEV", "QA")).toBe(false);
    expect(canEditStep("SUPPORT", "PRODUCT")).toBe(false);
  });
});

describe("processMapReadiness + isGoLiveReady", () => {
  it("ריק -> אדום", () => {
    const r = processMapReadiness({});
    expect(r.level).toBe("red");
    expect(r.confirmedRequired).toBe(0);
    expect(r.missing.length).toBe(r.totalRequired);
  });
  it("מלא -> ירוק ו-isGoLiveReady true", () => {
    const pm = confirmAllRequiredFields();
    expect(processMapReadiness(pm).level).toBe("green");
    expect(isGoLiveReady(emptyCtx({ processMap: pm }))).toBe(true);
  });
  it("שדה במצב pending אינו נספר כמאושר", () => {
    const pm = confirmAllRequiredFields();
    const firstKey = Object.keys(pm)[0];
    pm[firstKey] = { value: "x", status: "pending" };
    expect(processMapReadiness(pm).level).not.toBe("green");
  });
});

describe("התקדמות", () => {
  it("stageProgress סופר צעדים סגורים", () => {
    const stage = getStage("dev")!;
    const sp = stageProgress(stage, { "dev.functional": "done" });
    expect(sp.done).toBe(1);
    expect(sp.total).toBe(stage.steps.length);
  });
  it("overallProgress על כל השלבים", () => {
    const op = overallProgress({});
    expect(op.done).toBe(0);
    expect(op.total).toBe(STAGES.flatMap((s) => s.steps).length);
  });
});

describe("buildHandoverDoc — החיבור בין נוהל 1 לנוהל 2", () => {
  it("מסמך המעבר נבנה ממפת התהליכים שמולאה בנוהל 1", () => {
    const ctx = emptyCtx({
      processMap: {
        gds: { value: "both", status: "confirmed" },
        payByLink: { value: "yes", status: "confirmed" },
        clearingCapabilities: { value: JSON.stringify(["frameCapture", "getToken"]), status: "confirmed" },
      },
    });
    const doc = buildHandoverDoc(ctx);
    const allItems = doc.sections.flatMap((s) => s.items);
    const gds = allItems.find((i) => i.label.includes("GDS"));
    expect(gds?.value).toBe("שניהם");
    const pay = allItems.find((i) => i.label.includes("Pay by link"));
    expect(pay?.value).toBe("כן");
  });
});

describe("displayValue", () => {
  it("multiselect מוצג כתוויות מופרדות בפסיק", () => {
    const f = findField("clearingCapabilities")!;
    expect(displayValue(f, JSON.stringify(["frameCapture", "autoReconciliation"]))).toBe("תפיסת מסגרת, התאמות אוטומטיות");
  });
  it("ערך ריק מוצג כמקף", () => {
    const f = findField("airlines")!;
    expect(displayValue(f, null)).toBe("—");
  });
  it("nextStage מחזיר את השלב הבא", () => {
    expect(nextStage("prep")?.key).toBe("dev");
    expect(nextStage("support")).toBeUndefined();
  });
});
