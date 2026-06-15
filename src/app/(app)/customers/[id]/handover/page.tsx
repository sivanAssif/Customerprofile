import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildContext, daysSince } from "@/lib/customer";
import { buildHandoverDoc, THREE_MONTHS_DAYS } from "@/lib/lifecycle";
import { handoverCriteriaMet } from "@/lib/handover-ops";
import { HandoverPanel } from "@/components/HandoverPanel";
import { PrintButton } from "@/components/PrintButton";

function StatusDot({ status }: { status: string }) {
  const cls = status === "confirmed" ? "pill-green" : status === "na" ? "" : "pill-amber";
  const label = status === "confirmed" ? "מאושר" : status === "na" ? "לא רלוונטי" : "ממתין";
  return <span className={`pill ${cls || "pill-amber"}`}>{label}</span>;
}

export default async function HandoverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const [ctx, handover, contacts, issues, knowledge, integrations, modules, criteria] = await Promise.all([
    buildContext(id),
    prisma.handover.findUnique({ where: { customerId: id } }),
    prisma.contact.findMany({ where: { customerId: id } }),
    prisma.issue.findMany({ where: { customerId: id } }),
    prisma.knowledgeAsset.findMany({ where: { customerId: id } }),
    prisma.integration.findMany({ where: { customerId: id } }),
    prisma.moduleItem.findMany({ where: { customerId: id } }),
    handoverCriteriaMet(id),
  ]);

  const doc = buildHandoverDoc(ctx);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">מסמך מעבר לתמיכה</h2>
          <p className="text-sm text-muted">
            מסמך זה <strong>מתמלא אוטומטית</strong> מהמידע שנאסף לאורך נוהל 1 (מפת התהליכים, אנשי קשר, תקלות, מאגר ידע) — אין צורך להקליד מחדש.
          </p>
        </div>
        <PrintButton />
      </div>

      <HandoverPanel
        customerId={id}
        flags={{
          launchApproved: !!handover?.launchApproved,
          clientIndependent: !!handover?.clientIndependent,
          noOpenBlockers: !!handover?.noOpenBlockers,
        }}
        daysSinceGoLive={daysSince(customer.goLiveDate)}
        threeMonths={THREE_MONTHS_DAYS}
        signoffByPm={!!handover?.signoffByPm}
        signoffBySupport={!!handover?.signoffBySupport}
        criteriaMet={criteria.met}
        criteriaReasons={criteria.reasons}
        userRole={user.role}
      />

      {/* תיעוד אוטומטי ממפת התהליכים */}
      <section className="bg-surface border border-border rounded-xl overflow-hidden">
        <header className="px-4 py-2.5 bg-background border-b border-border">
          <h3 className="font-semibold text-sm">מיפוי התהליכים ב-TB (אוטומטי ממפת התהליכים)</h3>
        </header>
        <div className="divide-y divide-[var(--border)]">
          {doc.sections.map((s) => (
            <div key={s.title} className="px-4 py-3">
              <div className="text-xs font-semibold text-muted mb-1">{s.title}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                {s.items.map((it) => (
                  <div key={it.label} className="flex items-center gap-2 text-sm">
                    <span className="text-muted text-xs">{it.label}:</span>
                    <span className="text-xs flex-1">{it.value}</span>
                    <StatusDot status={it.status} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <PulledList title="מודולים פעילים" empty="לא תועדו מודולים">
        {modules.map((m) => (
          <li key={m.id}>
            {m.label ?? m.moduleKey} {m.active ? "" : "(לא פעיל)"}
          </li>
        ))}
      </PulledList>

      <PulledList title="אינטגרציות חיצוניות" empty="לא תועדו אינטגרציות">
        {integrations.map((i) => (
          <li key={i.id}>
            {i.name}
            {i.type ? ` · ${i.type}` : ""} {i.testedInProd ? "· נבדק בפרודקשן" : ""}
          </li>
        ))}
      </PulledList>

      <PulledList title="תקלות נפוצות ופתרונן" empty="לא תועדו תקלות">
        {issues.map((i) => (
          <li key={i.id}>
            <strong>{i.description}</strong>
            {i.resolution ? ` → ${i.resolution}` : ""}
          </li>
        ))}
      </PulledList>

      <PulledList title="אנשי קשר ובעלי עניין" empty="לא תועדו אנשי קשר">
        {contacts.map((c) => (
          <li key={c.id}>
            {c.name}
            {c.role ? ` · ${c.role}` : ""}
            {c.influenceNote ? ` — ${c.influenceNote}` : ""}
          </li>
        ))}
      </PulledList>

      <PulledList title="מאגר ידע" empty="לא תועדו פריטי ידע">
        {knowledge.map((k) => (
          <li key={k.id}>
            {k.title ?? k.type}
            {k.url ? ` · ${k.url}` : ""}
          </li>
        ))}
      </PulledList>
    </div>
  );
}

function PulledList({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const arr = Array.isArray(children) ? children : [children];
  const hasItems = arr.flat().filter(Boolean).length > 0;
  return (
    <section className="bg-surface border border-border rounded-xl overflow-hidden">
      <header className="px-4 py-2.5 bg-background border-b border-border">
        <h3 className="font-semibold text-sm">{title}</h3>
      </header>
      {hasItems ? (
        <ul className="px-6 py-3 text-sm list-disc flex flex-col gap-1">{children}</ul>
      ) : (
        <p className="px-4 py-3 text-sm text-muted">{empty}</p>
      )}
    </section>
  );
}
