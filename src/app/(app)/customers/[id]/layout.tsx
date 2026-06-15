import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { buildContext } from "@/lib/customer";
import { getStage } from "@/lib/lifecycle.config";
import { overallProgress, processMapReadiness } from "@/lib/lifecycle";
import { StatusPill } from "@/components/StatusPill";
import { ProfileTabs, type TabDef } from "@/components/ProfileTabs";

const TABS: TabDef[] = [
  { href: "", label: "סקירה" },
  { href: "/process-map", label: "מפת תהליכים" },
  { href: "/lifecycle", label: "מחזור חיים" },
  { href: "/data", label: "נתונים" },
  { href: "/handover", label: "מעבר לתמיכה" },
  { href: "/activity", label: "יומן פעילות" },
];

export default async function CustomerLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const ctx = await buildContext(id);
  const progress = overallProgress(ctx.stepStatus);
  const readiness = processMapReadiness(ctx.processMap);
  const stage = getStage(customer.currentStageKey);
  const baseHref = `/customers/${id}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm text-muted">
        <Link href="/" className="hover:text-foreground">
          לקוחות
        </Link>{" "}
        / {customer.name}
      </div>

      <div className="bg-surface border border-border rounded-xl p-5">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">{customer.name}</h1>
          {customer.accountId && <span className="text-xs text-muted">{customer.accountId}</span>}
          <span className="flex-1" />
          <StatusPill level={readiness.level} />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="text-sm text-muted whitespace-nowrap">
            שלב: <span className="text-foreground font-medium">{stage?.title}</span>
          </span>
          <div className="flex-1 h-2 bg-[#ececea] rounded-full overflow-hidden" dir="ltr">
            <div className="h-full bg-primary rounded-full" style={{ width: `${progress.pct}%` }} />
          </div>
          <span className="text-xs text-muted whitespace-nowrap">
            {progress.done}/{progress.total} צעדים
          </span>
        </div>
      </div>

      <ProfileTabs baseHref={baseHref} tabs={TABS} />

      <div>{children}</div>
    </div>
  );
}
