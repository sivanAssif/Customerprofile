/**
 * אינטגרציה — מנוע מחזור החיים מול Postgres אמיתי.
 * בודק מעבר שלב מלא: עדכון צעדים → אישור שער → התקדמות שלב + audit.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { performStepUpdate, performGateApproval } from "@/lib/lifecycle-ops";
import { getStage } from "@/lib/lifecycle.config";

let customerId: string;

beforeAll(async () => {
  const c = await prisma.customer.create({
    data: { name: "בדיקת שערים — " + Math.floor(Math.random() * 1e9) },
  });
  customerId = c.id;
});

afterAll(async () => {
  await prisma.customer.delete({ where: { id: customerId } }).catch(() => {});
  await prisma.$disconnect();
});

async function closeRequired(stageKey: string) {
  const stage = getStage(stageKey)!;
  for (const s of stage.steps.filter((x) => x.required)) {
    await performStepUpdate(customerId, s.key, "done", { name: "טסט" });
  }
}

describe("מעבר שלב הכנה → פיתוח", () => {
  it("אישור שער חסום כל עוד הצעדים לא הושלמו", async () => {
    const res = await performGateApproval(customerId, "prep", { name: "טסט" });
    expect(res.ok).toBe(false);
    const c = await prisma.customer.findUnique({ where: { id: customerId } });
    expect(c?.currentStageKey).toBe("prep");
  });

  it("לאחר סגירת הצעדים — אישור מצליח ומקדם ל-dev", async () => {
    await closeRequired("prep");
    const res = await performGateApproval(customerId, "prep", { id: undefined, name: "טסט" });
    expect(res.ok).toBe(true);
    expect(res.nextStageKey).toBe("dev");

    const c = await prisma.customer.findUnique({ where: { id: customerId } });
    expect(c?.currentStageKey).toBe("dev");

    // נרשמו approval + audit + stageProgress
    const approvals = await prisma.approval.count({ where: { customerId, gateKey: "prep" } });
    expect(approvals).toBe(1);
    const audit = await prisma.auditLog.count({ where: { customerId, action: "approved_gate" } });
    expect(audit).toBe(1);
    const prepProgress = await prisma.stageProgress.findUnique({
      where: { customerId_stageKey: { customerId, stageKey: "prep" } },
    });
    expect(prepProgress?.status).toBe("completed");
    const devProgress = await prisma.stageProgress.findUnique({
      where: { customerId_stageKey: { customerId, stageKey: "dev" } },
    });
    expect(devProgress?.status).toBe("in_progress");
  });

  it("לא ניתן לאשר שער של שלב שאינו הנוכחי", async () => {
    const res = await performGateApproval(customerId, "prep", { name: "טסט" });
    expect(res.ok).toBe(false);
    expect(res.error).toContain("השלב הנוכחי");
  });
});
