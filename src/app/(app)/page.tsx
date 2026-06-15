import Link from "next/link";
import { prisma } from "@/lib/db";
import { buildContext } from "@/lib/customer";
import { getStage } from "@/lib/lifecycle.config";
import { overallProgress, processMapReadiness } from "@/lib/lifecycle";
import { StatusPill } from "@/components/StatusPill";
import { NewCustomerForm } from "@/components/NewCustomerForm";

export default async function DashboardPage() {
  const customers = await prisma.customer.findMany({ orderBy: { createdAt: "desc" } });

  const rows = await Promise.all(
    customers.map(async (c) => {
      const ctx = await buildContext(c.id);
      const progress = overallProgress(ctx.stepStatus);
      const readiness = processMapReadiness(ctx.processMap);
      const stage = getStage(c.currentStageKey);
      return { c, progress, readiness, stageTitle: stage?.title ?? c.currentStageKey };
    }),
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">לקוחות</h1>
          <p className="text-sm text-muted">מחזור חיי הלקוח — מהקליטה ועד התמיכה השוטפת</p>
        </div>
        <NewCustomerForm />
      </div>

      {rows.length === 0 ? (
        <div className="bg-surface border border-border rounded-xl p-8 text-center text-muted">
          אין עדיין לקוחות. לחצו על "לקוח חדש" כדי להתחיל.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map(({ c, progress, readiness, stageTitle }) => (
            <Link
              key={c.id}
              href={`/customers/${c.id}`}
              className="bg-surface border border-border rounded-xl p-4 hover:border-primary transition-colors block"
            >
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-semibold text-lg">{c.name}</span>
                {c.accountId && <span className="text-xs text-muted">{c.accountId}</span>}
                <span className="flex-1" />
                <span className="text-xs text-muted">שלב נוכחי:</span>
                <span className="text-sm font-medium">{stageTitle}</span>
                <StatusPill level={readiness.level} />
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1 h-2 bg-[#ececea] rounded-full overflow-hidden" dir="ltr">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${progress.pct}%` }} />
                </div>
                <span className="text-xs text-muted whitespace-nowrap">
                  {progress.done}/{progress.total} צעדים
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
