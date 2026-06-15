/**
 * אינטגרציה — מודולים תומכים (CRUD גנרי) מול Postgres אמיתי.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/db";
import { performAddItem, performDeleteItem, listItems } from "@/lib/modules-ops";

let customerId: string;

beforeAll(async () => {
  const c = await prisma.customer.create({ data: { name: "בדיקת מודולים — " + Math.floor(Math.random() * 1e9) } });
  customerId = c.id;
});

afterAll(async () => {
  await prisma.customer.delete({ where: { id: customerId } }).catch(() => {});
  await prisma.$disconnect();
});

describe("הוספה ומחיקה גנרית", () => {
  it("הוספת איש קשר עם הערת פוליטיקה (עברית)", async () => {
    const res = await performAddItem("contacts", customerId, {
      name: "דנה כהן",
      role: "סמנכ\"לית תפעול",
      contact: "dana@client.com",
      influenceNote: "מקבלת ההחלטות בפועל",
    });
    expect(res.ok).toBe(true);
    const items = await listItems("contacts", customerId);
    expect(items.length).toBe(1);
    expect(items[0].influenceNote).toBe("מקבלת ההחלטות בפועל");
  });

  it("שדה חובה חסר → שגיאה", async () => {
    const res = await performAddItem("contacts", customerId, { role: "ללא שם" });
    expect(res.ok).toBe(false);
    expect(res.error).toContain("שם");
  });

  it("מודול: moduleKey נגזר מהתווית ו-active ברירת מחדל true", async () => {
    const res = await performAddItem("modules", customerId, { label: "ניהול הזמנות" });
    expect(res.ok).toBe(true);
    const items = await listItems("modules", customerId);
    expect(items[0].moduleKey).toBe("ניהול הזמנות");
    expect(items[0].active).toBe(true);
  });

  it("מחיקה מוגבלת ללקוח (לא ניתן למחוק פריט של לקוח אחר)", async () => {
    const other = await prisma.customer.create({ data: { name: "אחר" } });
    const added = await performAddItem("issues", other.id, { description: "תקלה" });
    const del = await performDeleteItem("issues", customerId, added.id!); // customerId שגוי
    expect(del.ok).toBe(false);
    await prisma.customer.delete({ where: { id: other.id } });
  });

  it("סוג לא מוכר נדחה", async () => {
    const res = await performAddItem("bogus", customerId, { x: 1 });
    expect(res.ok).toBe(false);
  });
});
