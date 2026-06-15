/**
 * אינטגרציה מול Postgres אמיתי (דורש `npm run db:dev`).
 * בודק את ה-round-trip ל-DB ואת החיבור נוהל 1 → נוהל 2 (buildContext + buildHandoverDoc).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { buildContext } from "@/lib/customer";
import { processMapReadiness, evaluateGate, buildHandoverDoc } from "@/lib/lifecycle";
import { PROCESS_MAP, getStage } from "@/lib/lifecycle.config";

let customerId: string;

beforeAll(async () => {
  const c = await prisma.customer.create({
    data: { name: "בדיקת אינטגרציה — " + Math.floor(Math.random() * 1e9), accountId: "TB-TEST" },
  });
  customerId = c.id;
});

afterAll(async () => {
  await prisma.customer.delete({ where: { id: customerId } }).catch(() => {});
  await prisma.$disconnect();
});

describe("מפת תהליכים — round-trip ל-DB", () => {
  it("שמירה וטעינה של ערך עברי (UTF-8) שורדת", async () => {
    await prisma.processMapEntry.create({
      data: { customerId, fieldKey: "journalEntryMethod", value: "שיטה מרוכזת חודשית", status: "confirmed" },
    });
    const ctx = await buildContext(customerId);
    expect(ctx.processMap["journalEntryMethod"]?.value).toBe("שיטה מרוכזת חודשית");
    expect(ctx.processMap["journalEntryMethod"]?.status).toBe("confirmed");
  });

  it("מילוי כל השדות הנדרשים → מוכנות ירוקה", async () => {
    const required = PROCESS_MAP.flatMap((g) => g.fields).filter((f) => f.required);
    for (const f of required) {
      await prisma.processMapEntry.upsert({
        where: { customerId_fieldKey: { customerId, fieldKey: f.key } },
        update: { status: "confirmed", value: "x" },
        create: { customerId, fieldKey: f.key, value: "x", status: "confirmed" },
      });
    }
    const ctx = await buildContext(customerId);
    expect(processMapReadiness(ctx.processMap).level).toBe("green");
  });
});

describe("שערי מעבר מול DB", () => {
  it("שער ההכנה נפתח לאחר סגירת הצעדים הנדרשים", async () => {
    const prep = getStage("prep")!;
    for (const s of prep.steps.filter((x) => x.required)) {
      await prisma.stepState.upsert({
        where: { customerId_stepKey: { customerId, stepKey: s.key } },
        update: { status: "done" },
        create: { customerId, stepKey: s.key, stageKey: "prep", status: "done" },
      });
    }
    const ctx = await buildContext(customerId);
    expect(evaluateGate("prep", ctx).open).toBe(true);
  });

  it("שער המעבר לתמיכה חסום עד שעוברים 3 חודשים מהעלייה", async () => {
    const ho = getStage("stabilization")!;
    for (const s of ho.steps.filter((x) => x.required)) {
      await prisma.stepState.upsert({
        where: { customerId_stepKey: { customerId, stepKey: s.key } },
        update: { status: "done" },
        create: { customerId, stepKey: s.key, stageKey: "stabilization", status: "done" },
      });
    }
    // עלייה לפני שבוע — חסום
    await prisma.customer.update({
      where: { id: customerId },
      data: { goLiveDate: new Date(Date.now() - 7 * 24 * 3600 * 1000) },
    });
    let ctx = await buildContext(customerId);
    expect(evaluateGate("stabilization", ctx).open).toBe(false);

    // עלייה לפני 100 ימים — פתוח
    await prisma.customer.update({
      where: { id: customerId },
      data: { goLiveDate: new Date(Date.now() - 100 * 24 * 3600 * 1000) },
    });
    ctx = await buildContext(customerId);
    expect(evaluateGate("stabilization", ctx).open).toBe(true);
  });
});

describe("החיבור נוהל 1 → נוהל 2", () => {
  it("מסמך המעבר נבנה אוטומטית מהמידע שמולא במפת התהליכים", async () => {
    await prisma.processMapEntry.upsert({
      where: { customerId_fieldKey: { customerId, fieldKey: "gds" } },
      update: { value: "both", status: "confirmed" },
      create: { customerId, fieldKey: "gds", value: "both", status: "confirmed" },
    });
    const ctx = await buildContext(customerId);
    const doc = buildHandoverDoc(ctx);
    const gds = doc.sections.flatMap((s) => s.items).find((i) => i.label.includes("GDS"));
    expect(gds?.value).toBe("שניהם");
  });
});
