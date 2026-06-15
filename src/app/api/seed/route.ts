import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { Role } from "@/lib/lifecycle.config";

export const dynamic = "force-dynamic";

const USERS: { name: string; email: string; role: Role }[] = [
  { name: "סיון (מנהל פרויקט)", email: "pm@galor.com", role: "PM" },
  { name: "דנה (מוצר)", email: "product@galor.com", role: "PRODUCT" },
  { name: "אורי (פיתוח)", email: "dev@galor.com", role: "DEV" },
  { name: "מאיה (QA)", email: "qa@galor.com", role: "QA" },
  { name: "יוסי (תמיכה)", email: "support@galor.com", role: "SUPPORT" },
  { name: "רונית (CSM)", email: "csm@galor.com", role: "CSM" },
  { name: "הנהלה", email: "mgmt@galor.com", role: "MANAGEMENT" },
];

/**
 * נתיב seed חד-פעמי לסביבת הענן. מוגן בטוקן (SESSION_SECRET).
 * שימוש:  GET /api/seed?token=<SESSION_SECRET>
 */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!process.env.SESSION_SECRET || token !== process.env.SESSION_SECRET) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  try {
    const passwordHash = await bcrypt.hash(process.env.DEV_USER_PASSWORD || "travel", 10);
    for (const u of USERS) {
      await prisma.user.upsert({
        where: { email: u.email },
        update: { name: u.name, role: u.role, passwordHash },
        create: { ...u, passwordHash },
      });
    }

    const demoName = "Magic Carpet Travel";
    const existing = await prisma.customer.findFirst({ where: { name: demoName } });
    if (!existing) {
      await prisma.customer.create({
        data: {
          name: demoName,
          accountId: "TB-DEMO-001",
          type: "מפעיל תיירות סיטונאי",
          csmName: "רונית (CSM)",
          currentStageKey: "prep",
          stageProgress: { create: { stageKey: "prep", status: "in_progress", startedAt: new Date() } },
        },
      });
    }

    return NextResponse.json({ ok: true, usersSeeded: USERS.length, password: process.env.DEV_USER_PASSWORD || "travel" });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
