import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

function fmt(d: Date): string {
  return new Date(d).toLocaleString("he-IL");
}

const ACTION_LABELS: Record<string, string> = {
  created_customer: "נוצר לקוח",
  updated_process_map: "עודכנה מפת תהליכים",
  updated_step: "עודכן צעד",
  approved_gate: "אושר מעבר שלב",
};

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const logs = await prisma.auditLog.findMany({
    where: { customerId: id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="bg-surface border border-border rounded-xl p-5">
      <h2 className="font-semibold mb-3">יומן פעילות</h2>
      {logs.length === 0 ? (
        <p className="text-sm text-muted">אין עדיין פעילות מתועדת.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-[var(--border)]">
          {logs.map((l) => (
            <li key={l.id} className="py-2 flex items-center gap-2 text-sm flex-wrap">
              <span className="font-medium">{ACTION_LABELS[l.action] ?? l.action}</span>
              {l.detail && <span className="text-muted">· {l.detail}</span>}
              <span className="flex-1" />
              <span className="text-xs text-muted">
                {l.actorName ?? "מערכת"} · {fmt(l.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
