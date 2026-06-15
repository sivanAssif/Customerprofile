"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/lib/actions/auth";

const DEMO_ACCOUNTS = [
  { email: "pm@galor.com", label: "מנהל פרויקט" },
  { email: "product@galor.com", label: "מוצר" },
  { email: "dev@galor.com", label: "פיתוח" },
  { email: "qa@galor.com", label: "QA" },
  { email: "support@galor.com", label: "תמיכה" },
  { email: "csm@galor.com", label: "CSM" },
];

export default function LoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, {});

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border rounded-xl p-8 shadow-sm">
        <h1 className="text-xl font-bold mb-1">פרופיל לקוח · TravelBooster</h1>
        <p className="text-sm text-muted mb-6">התחברות למערכת ניהול מחזור חיי הלקוח</p>

        <form action={formAction} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">אימייל</span>
            <input
              name="email"
              type="email"
              autoComplete="username"
              defaultValue="pm@galor.com"
              className="border border-border rounded-lg px-3 py-2 bg-[#fafaf8] focus:outline-2 focus:outline-primary"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-muted">סיסמה</span>
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              defaultValue="travel"
              className="border border-border rounded-lg px-3 py-2 bg-[#fafaf8] focus:outline-2 focus:outline-primary"
            />
          </label>

          {state?.error && (
            <p className="text-sm text-[var(--red-fg)] bg-[var(--red-bg)] rounded-lg px-3 py-2">{state.error}</p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="mt-2 bg-primary hover:bg-primary-dark text-white font-semibold rounded-lg px-4 py-2 disabled:opacity-60"
          >
            {pending ? "מתחבר…" : "התחברות"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-border">
          <p className="text-xs text-muted mb-2">חשבונות הדגמה (סיסמה לכולם: travel) — לחיצה ממלאת אימייל:</p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={(e) => {
                  const form = (e.currentTarget.closest("div.bg-surface") as HTMLElement)?.querySelector(
                    'input[name="email"]',
                  ) as HTMLInputElement | null;
                  if (form) form.value = a.email;
                }}
                className="text-xs border border-border rounded-full px-2.5 py-1 hover:bg-background"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
