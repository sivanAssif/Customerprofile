/**
 * lifecycle-ops.ts — פעולות ה-DB של מנוע מחזור החיים (ללא auth/Next).
 * השכבה הזו נבדקת ב-integration tests מול Postgres אמיתי.
 * ה-Server Actions עוטפים אותה עם בדיקות הרשאה ו-revalidate.
 */
import { prisma } from "./db";
import { buildContext } from "./customer";
import { evaluateGate } from "./lifecycle";
import { getStage, nextStage, findStep, stageOfStep, type StepStatusValue } from "./lifecycle.config";

export interface Actor {
  id?: string;
  name?: string;
}

export interface OpResult {
  ok: boolean;
  error?: string;
  nextStageKey?: string;
}

export async function performStepUpdate(
  customerId: string,
  stepKey: string,
  status: StepStatusValue,
  actor: Actor = {},
): Promise<OpResult> {
  const step = findStep(stepKey);
  const stage = stageOfStep(stepKey);
  if (!step || !stage) return { ok: false, error: "צעד לא מוכר" };

  await prisma.stepState.upsert({
    where: { customerId_stepKey: { customerId, stepKey } },
    update: { status },
    create: { customerId, stepKey, stageKey: stage.key, status },
  });
  await prisma.auditLog.create({
    data: {
      customerId,
      actorId: actor.id ?? null,
      actorName: actor.name ?? null,
      action: "updated_step",
      entity: "step",
      detail: `${step.title} → ${status}`,
    },
  });
  return { ok: true };
}

/** מבצע מעבר שלב אם השער פתוח והשלב הוא הנוכחי. אינו בודק הרשאות תפקיד (זה תפקיד ה-action). */
export async function performGateApproval(
  customerId: string,
  stageKey: string,
  actor: Actor = {},
  comment?: string,
): Promise<OpResult> {
  const stage = getStage(stageKey);
  if (!stage?.gate) return { ok: false, error: "אין שער מעבר לשלב זה" };

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) return { ok: false, error: "לקוח לא נמצא" };
  if (customer.currentStageKey !== stageKey) {
    return { ok: false, error: "לא ניתן לאשר שער של שלב שאינו השלב הנוכחי" };
  }

  const ctx = await buildContext(customerId);
  const gate = evaluateGate(stageKey, ctx);
  if (!gate.open) {
    return { ok: false, error: "תנאי השער טרם הושלמו: " + gate.reasons.join("; ") };
  }

  const next = nextStage(stageKey);

  await prisma.$transaction(async (tx) => {
    await tx.approval.create({
      data: { customerId, gateKey: stageKey, approverId: actor.id ?? null, decision: "approve", comment: comment || null },
    });
    await tx.stageProgress.upsert({
      where: { customerId_stageKey: { customerId, stageKey } },
      update: { status: "completed", completedAt: new Date() },
      create: { customerId, stageKey, status: "completed", completedAt: new Date() },
    });
    if (next) {
      await tx.stageProgress.upsert({
        where: { customerId_stageKey: { customerId, stageKey: next.key } },
        update: { status: "in_progress", startedAt: new Date() },
        create: { customerId, stageKey: next.key, status: "in_progress", startedAt: new Date() },
      });
      await tx.customer.update({ where: { id: customerId }, data: { currentStageKey: next.key } });
    }
    await tx.auditLog.create({
      data: {
        customerId,
        actorId: actor.id ?? null,
        actorName: actor.name ?? null,
        action: "approved_gate",
        entity: "gate",
        detail: `${stage.title}${next ? ` → ${next.title}` : ""}`,
      },
    });
  });

  return { ok: true, nextStageKey: next?.key };
}
