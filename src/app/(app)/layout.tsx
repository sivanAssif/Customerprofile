import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";
import { ROLE_LABELS } from "@/lib/lifecycle.config";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-surface border-b border-border no-print">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link href="/" className="font-bold text-foreground whitespace-nowrap">
            פרופיל לקוח <span className="text-primary">· TravelBooster</span>
          </Link>
          <nav className="flex items-center gap-3 text-sm text-muted">
            <Link href="/" className="hover:text-foreground">
              לקוחות
            </Link>
          </nav>
          <div className="flex-1" />
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted">
              {user.name} · <span className="text-foreground">{ROLE_LABELS[user.role]}</span>
            </span>
            <form action={logoutAction}>
              <button className="text-xs border border-border rounded-lg px-3 py-1.5 hover:bg-background">
                התנתקות
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-5xl mx-auto px-4 py-6">{children}</div>
      </main>
    </div>
  );
}
