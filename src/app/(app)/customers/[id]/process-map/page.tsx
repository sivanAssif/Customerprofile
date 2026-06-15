import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ProcessMapEditor, type EntryValue } from "@/components/ProcessMapEditor";
import type { EntryStatus } from "@/lib/lifecycle";

export default async function ProcessMapPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const rows = await prisma.processMapEntry.findMany({ where: { customerId: id } });
  const entries: Record<string, EntryValue> = {};
  for (const r of rows) entries[r.fieldKey] = { value: r.value, status: r.status as EntryStatus, note: r.note };

  // הנהלה צופה בלבד; שאר התפקידים יכולים לערוך (החידוד המלא של הרשאות per-field — Phase F)
  const canEdit = user.role !== "MANAGEMENT";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="font-semibold">מפת התהליכים ב-TravelBooster</h2>
          <p className="text-sm text-muted">
            מילוי הדרגתי לאורך הפרויקט. שדות מאושרים מזינים את צ'קליסט המוכנות ואת מסמך המעבר לתמיכה.
          </p>
        </div>
        {!canEdit && <span className="pill pill-amber">צפייה בלבד</span>}
      </div>
      <ProcessMapEditor customerId={id} entries={entries} canEdit={canEdit} />
    </div>
  );
}
