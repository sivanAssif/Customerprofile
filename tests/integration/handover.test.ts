/**
 * אינטגרציה — שלב המעבר לתמיכה מול Postgres אמיתי.
 * בודק תנאי מעבר, חסימת חתימה לפני מילוי התנאים, וחתימת שני הגורמים.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { setHandoverFlag, handoverCriteriaMet, performSignoff } from "@/lib/handover-ops";

let customerId: string;

beforeAll(async () => {
  const c = await prisma.customer.create({
    data: {
      name: "בדיקת מעבר — " + Math.floor(Math.random() * 1e9),
      goLiveDate: new Date(Date.now() - 100 * 24 * 3600 * 1000),
    },
  });
  customerId = c.id;
});

afterAll(async () => {
  await prisma.customer.delete({ where: { id: customerId } }).catch(() => {});
  await prisma.$disconnect();
});

describe("תנאי מעבר וחתימה", () => {
  it("חתימה חסומה כל עוד התנאים לא מולאו", async () => {
    const res = await performSignoff(customerId, "pm");
    expect(res.ok).toBe(false);
    const criteria = await handoverCriteriaMet(customerId);
    expect(criteria.met).toBe(false);
  });

  it("מילוי כל התנאים → criteria.met = true", async () => {
    await setHandoverFlag(customerId, "launchApproved", true);
    await setHandoverFlag(customerId, "clientIndependent", true);
    await setHandoverFlag(customerId, "noOpenBlockers", true);
    const criteria = await handoverCriteriaMet(customerId);
    expect(criteria.met).toBe(true);
  });

  it("חתימת שני הגורמים מסמנת signoffAt", async () => {
    expect((await performSignoff(customerId, "pm")).ok).toBe(true);
    expect((await performSignoff(customerId, "support")).ok).toBe(true);
    const ho = await prisma.handover.findUnique({ where: { customerId } });
    expect(ho?.signoffByPm).toBe(true);
    expect(ho?.signoffBySupport).toBe(true);
    expect(ho?.signoffAt).not.toBeNull();
  });

  it("שדה תנאי לא תקין נדחה", async () => {
    const res = await setHandoverFlag(customerId, "bogus", true);
    expect(res.ok).toBe(false);
  });
});
