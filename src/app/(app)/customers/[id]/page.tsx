import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { buildContext, daysSince } from "@/lib/customer";
import { processMapReadiness } from "@/lib/lifecycle";
import { getStage } from "@/lib/lifecycle.config";

function fmtDate(d: Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("he-IL");
}

export default async function OverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const ctx = await buildContext(id);
  const readiness = processMapReadiness(ctx.processMap);
  const stage = getStage(customer.currentStageKey);
  const days = daysSince(customer.goLiveDate);

  const facts: { label: string; value: string }[] = [
    { label: "מזהה חשבון", value: customer.accountId ?? "—" },
    { label: "סוג", value: customer.type ?? "—" },
    { label: "CSM אחראי", value: customer.csmName ?? "—" },
    { label: "תאריך עלייה לאוויר", value: fmtDate(customer.goLiveDate) },
    { label: "ימים מהעלייה", value: days != null ? String(days) : "—" },
    { label: "שלב נוכחי", value: stage?.title ?? customer.currentStageKey },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className="bg-surface border border-border rounded-xl p-5">
        <h2 className="font-semibold mb-3">פרטי הלקוח</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {facts.map((f) => (
            <div key={f.label}>
              <div className="text-xs text-muted">{f.label}</div>
              <div className="text-sm font-medium">{f.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">מוכנות מפת התהליכים</h2>
          <Link href={`/customers/${id}/process-map`} className="text-sm text-primary hover:underline">
            לעריכה →
          </Link>
        </div>
        <p className="text-sm text-muted mt-1">
          {readiness.confirmedRequired}/{readiness.totalRequired} שדות נדרשים אושרו ({readiness.pct}%)
        </p>
        {readiness.missing.length > 0 && (
          <div className="mt-3">
            <div className="text-xs text-muted mb-1">חסרים לאישור:</div>
            <div className="flex flex-wrap gap-1.5">
              {readiness.missing.map((f) => (
                <span key={f.key} className="text-xs border border-border rounded-full px-2.5 py-1">
                  {f.label}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
