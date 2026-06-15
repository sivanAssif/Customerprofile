import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildContext } from "@/lib/customer";
import { evaluateGate, canApproveGate } from "@/lib/lifecycle";
import { getStage, ROLE_LABELS, type StepStatusValue } from "@/lib/lifecycle.config";
import { LifecycleTimeline } from "@/components/LifecycleTimeline";

export default async function LifecyclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const ctx = await buildContext(id);
  const gateEval = evaluateGate(customer.currentStageKey, ctx);
  const canApprove = canApproveGate(customer.currentStageKey, user.role);
  const stage = getStage(customer.currentStageKey);

  // "המשימות שלי" — צעדי השלב הנוכחי באחריות התפקיד שלי שטרם הושלמו
  const myTasks = (stage?.steps ?? []).filter(
    (s) => s.ownerRole === user.role && (ctx.stepStatus[s.key] ?? "pending") !== "done" && (ctx.stepStatus[s.key] ?? "pending") !== "na",
  );

  return (
    <div className="flex flex-col gap-4">
      {myTasks.length > 0 && (
        <section className="bg-[var(--amber-bg)] border border-[var(--amber-fg)]/30 rounded-xl p-4">
          <h2 className="font-semibold text-sm text-[var(--amber-fg)] mb-1">
            המשימות שלי בשלב זה ({ROLE_LABELS[user.role]})
          </h2>
          <ul className="text-sm list-disc pr-5">
            {myTasks.map((t) => (
              <li key={t.key}>{t.title}</li>
            ))}
          </ul>
        </section>
      )}

      <LifecycleTimeline
        customerId={id}
        currentStageKey={customer.currentStageKey}
        stepStatus={ctx.stepStatus as Record<string, StepStatusValue>}
        gate={{ open: gateEval.open, reasons: gateEval.reasons, blockingStepKeys: gateEval.blockingSteps.map((b) => b.key) }}
        canApprove={canApprove}
        userRole={user.role}
      />
    </div>
  );
}
