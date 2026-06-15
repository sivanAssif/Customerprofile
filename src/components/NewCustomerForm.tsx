"use client";

import { useActionState, useState } from "react";
import { createCustomer, type CreateCustomerState } from "@/lib/actions/customers";

export function NewCustomerForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<CreateCustomerState, FormData>(createCustomer, {});

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg px-4 py-2"
      >
        + לקוח חדש
      </button>
    );
  }

  return (
    <form action={formAction} className="bg-surface border border-border rounded-xl p-4 flex flex-col gap-3 w-full">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted">שם הלקוח *</span>
          <input name="name" autoFocus className="border border-border rounded-lg px-3 py-2 bg-[#fafaf8]" placeholder="לדוגמה: Magic Carpet Travel" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted">מזהה חשבון</span>
          <input name="accountId" className="border border-border rounded-lg px-3 py-2 bg-[#fafaf8]" placeholder="TB-..." />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-muted">סוג</span>
          <input name="type" className="border border-border rounded-lg px-3 py-2 bg-[#fafaf8]" placeholder="מפעיל תיירות סיטונאי" />
        </label>
      </div>
      {state?.error && <p className="text-sm text-[var(--red-fg)]">{state.error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg px-4 py-2 disabled:opacity-60">
          {pending ? "יוצר…" : "צור פרופיל"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="text-sm border border-border rounded-lg px-4 py-2 hover:bg-background">
          ביטול
        </button>
      </div>
    </form>
  );
}
