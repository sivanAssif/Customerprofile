/**
 * handover-ops.ts — פעולות DB לשלב המעבר לתמיכה (ללא auth/Next). נבדק ב-integration.
 */
import { prisma } from "./db";
import { daysSince } from "./customer";
import { THREE_MONTHS_DAYS } from "./lifecycle";

export type HandoverFlag = "launchApproved" | "clientIndependent" | "noOpenBlockers";
const FLAGS: HandoverFlag[] = ["launchApproved", "clientIndependent", "noOpenBlockers"];

export interface HandoverOpResult {
  ok: boolean;
  error?: string;
}

export async function setHandoverFlag(
  customerId: string,
  field: string,
  value: boolean,
  actor: { id?: string; name?: string } = {},
): Promise<HandoverOpResult> {
  if (!FLAGS.includes(field as HandoverFlag)) return { ok: false, error: "שדה לא תקין" };
  await prisma.handover.upsert({
    where: { customerId },
    update: { [field]: value },
    create: { customerId, [field]: value },
  });
  await prisma.auditLog.create({
    data: { customerId, actorId: actor.id ?? null, actorName: actor.name ?? null, action: "updated_handover", entity: "handover", detail: `${field}=${value}` },
  });
  return { ok: true };
}

/** האם תנאי המעבר (נוהל 2 §2) מולאו: עלייה אושרה, ≥3 חודשים, עצמאות הלקוח, אין חוסמים */
export async function handoverCriteriaMet(customerId: string): Promise<{ met: boolean; reasons: string[] }> {
  const [customer, ho] = await Promise.all([
    prisma.customer.findUnique({ where: { id: customerId } }),
    prisma.handover.findUnique({ where: { customerId } }),
  ]);
  const days = daysSince(customer?.goLiveDate);
  const reasons: string[] = [];
  if (!ho?.launchApproved) reasons.push("העלייה לאוויר טרם אושרה");
  if (days == null || days < THREE_MONTHS_DAYS) reasons.push(`טרם עברו ${THREE_MONTHS_DAYS} ימים מהעלייה`);
  if (!ho?.clientIndependent) reasons.push("הלקוח עדיין לא עובד עצמאית");
  if (!ho?.noOpenBlockers) reasons.push("יש עבודה פתוחה חוסמת");
  return { met: reasons.length === 0, reasons };
}

export async function performSignoff(
  customerId: string,
  which: "pm" | "support",
  actor: { id?: string; name?: string } = {},
): Promise<HandoverOpResult> {
  const criteria = await handoverCriteriaMet(customerId);
  if (!criteria.met) {
    return { ok: false, error: "יש להשלים את תנאי המעבר לפני חתימה: " + criteria.reasons.join("; ") };
  }
  const data = which === "pm" ? { signoffByPm: true } : { signoffBySupport: true };
  const updated = await prisma.handover.upsert({
    where: { customerId },
    update: data,
    create: { customerId, ...data },
  });
  if (updated.signoffByPm && updated.signoffBySupport && !updated.signoffAt) {
    await prisma.handover.update({ where: { customerId }, data: { signoffAt: new Date() } });
  }
  await prisma.auditLog.create({
    data: { customerId, actorId: actor.id ?? null, actorName: actor.name ?? null, action: "handover_signoff", entity: "handover", detail: which },
  });
  return { ok: true };
}
