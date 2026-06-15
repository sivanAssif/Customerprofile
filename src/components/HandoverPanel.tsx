"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@/lib/lifecycle.config";
import { toggleHandoverFlag, signoffHandover } from "@/lib/actions/handover";

export interface HandoverFlags {
  launchApproved: boolean;
  clientIndependent: boolean;
  noOpenBlockers: boolean;
}

export function HandoverPanel({
  customerId,
  flags,
  daysSinceGoLive,
  threeMonths,
  signoffByPm,
  signoffBySupport,
  criteriaMet,
  criteriaReasons,
  userRole,
}: {
  customerId: string;
  flags: HandoverFlags;
  daysSinceGoLive: number | null;
  threeMonths: number;
  signoffByPm: boolean;
  signoffBySupport: boolean;
  criteriaMet: boolean;
  criteriaReasons: string[];
  userRole: Role;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const canEditFlags = userRole === "PM" || userRole === "SUPPORT";

  function toggle(field: keyof HandoverFlags, value: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await toggleHandoverFlag(customerId, field, value);
      if (!res.ok) setError(res.error ?? "שגיאה");
      router.refresh();
    });
  }

  function sign(which: "pm" | "support") {
    setError(null);
    startTransition(async () => {
      const res = await signoffHandover(customerId, which);
      if (!res.ok) setError(res.error ?? "שגיאה");
      router.refresh();
    });
  }

  const timeOk = daysSinceGoLive != null && daysSinceGoLive >= threeMonths;

  const criteria: { key: keyof HandoverFlags | "time"; label: string; checked: boolean; editable: boolean }[] = [
    { key: "launchApproved", label: "העלייה לאוויר אושרה ע\"י הלקוח ומנהל הפרויקט", checked: flags.launchApproved, editable: canEditFlags },
    {
      key: "time",
      label: `עברו לפחות ${threeMonths} ימים מהעלייה (כעת: ${daysSinceGoLive ?? "לא הוגדר"})`,
      checked: timeOk,
      editable: false,
    },
    { key: "noOpenBlockers", label: "אין עבודה פתוחה המשפיעה על התפעול", checked: flags.noOpenBlockers, editable: canEditFlags },
    { key: "clientIndependent", label: "הלקוח עובד עצמאית עם המערכת", checked: flags.clientIndependent, editable: canEditFlags },
  ];

  return (
    <div className="flex flex-col gap-4">
      <section className="bg-surface border border-border rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">תנאי המעבר לתמיכה (נוהל 2 · §2)</h3>
        <div className="flex flex-col gap-2">
          {criteria.map((c) => (
            <label key={c.key} className={`flex items-center gap-2 text-sm ${c.editable ? "cursor-pointer" : ""}`}>
              <input
                type="checkbox"
                checked={c.checked}
                disabled={!c.editable || pending}
                onChange={(e) => c.key !== "time" && toggle(c.key, e.target.checked)}
                className="w-4 h-4 accent-[var(--primary)]"
              />
              <span className={c.checked ? "" : "text-muted"}>{c.label}</span>
              {c.key === "time" && (
                <span className={`pill ${timeOk ? "pill-green" : "pill-amber"}`}>{timeOk ? "תקין" : "טרם"}</span>
              )}
            </label>
          ))}
        </div>
      </section>

      <section className="bg-surface border border-border rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">חתימת מעבר רשמית</h3>
        {!criteriaMet && (
          <div className="text-sm text-[var(--amber-fg)] bg-[var(--amber-bg)] rounded-lg px-3 py-2 mb-3">
            יש להשלים את תנאי המעבר לפני חתימה:
            <ul className="list-disc pr-5 mt-1">
              {criteriaReasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SignoffBox
            title="מנהל הפרויקט"
            signed={signoffByPm}
            canSign={userRole === "PM" && criteriaMet && !signoffByPm}
            onSign={() => sign("pm")}
            pending={pending}
          />
          <SignoffBox
            title="מנהל התמיכה"
            signed={signoffBySupport}
            canSign={userRole === "SUPPORT" && criteriaMet && !signoffBySupport}
            onSign={() => sign("support")}
            pending={pending}
          />
        </div>
        {signoffByPm && signoffBySupport && (
          <p className="text-sm text-[var(--green-fg)] mt-3">
            ✓ שני הגורמים חתמו — ניתן לאשר את שער המעבר ל"תמיכה שוטפת" בטאב מחזור החיים.
          </p>
        )}
        {error && <p className="text-sm text-[var(--red-fg)] mt-2">{error}</p>}
      </section>
    </div>
  );
}

function SignoffBox({
  title,
  signed,
  canSign,
  onSign,
  pending,
}: {
  title: string;
  signed: boolean;
  canSign: boolean;
  onSign: () => void;
  pending: boolean;
}) {
  return (
    <div className="border border-border rounded-lg p-3 flex items-center justify-between">
      <span className="text-sm font-medium">{title}</span>
      {signed ? (
        <span className="pill pill-green">חתום ✓</span>
      ) : canSign ? (
        <button
          onClick={onSign}
          disabled={pending}
          className="bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-lg px-3 py-1.5 disabled:opacity-60"
        >
          חתום
        </button>
      ) : (
        <span className="text-xs text-muted">ממתין</span>
      )}
    </div>
  );
}
