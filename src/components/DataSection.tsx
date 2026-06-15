"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ModFieldDef } from "@/lib/modules.config";
import { addItem, deleteItem } from "@/lib/actions/modules";

export interface DataItem {
  id: string;
  [key: string]: unknown;
}

function display(field: ModFieldDef, value: unknown): string {
  if (value == null || value === "") return "—";
  if (field.type === "bool") return value ? "כן" : "לא";
  if (field.type === "date") return new Date(String(value)).toLocaleDateString("he-IL");
  if (field.type === "select") return field.options?.find((o) => o.value === value)?.label ?? String(value);
  return String(value);
}

export function DataSection({
  kind,
  customerId,
  title,
  addLabel,
  fields,
  items,
  canEdit,
}: {
  kind: string;
  customerId: string;
  title: string;
  addLabel: string;
  fields: ModFieldDef[];
  items: DataItem[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onAdd(formData: FormData) {
    setError(null);
    const input: Record<string, unknown> = {};
    for (const f of fields) {
      input[f.key] = f.type === "bool" ? formData.get(f.key) === "on" : formData.get(f.key);
    }
    startTransition(async () => {
      const res = await addItem(kind, customerId, input);
      if (!res.ok) setError(res.error ?? "שגיאה");
      else setOpen(false);
      router.refresh();
    });
  }

  function onDelete(id: string) {
    startTransition(async () => {
      const res = await deleteItem(kind, customerId, id);
      if (!res.ok) setError(res.error ?? "שגיאה");
      router.refresh();
    });
  }

  return (
    <section className="bg-surface border border-border rounded-xl overflow-hidden" data-section={kind}>
      <header className="px-4 py-2.5 bg-background border-b border-border flex items-center justify-between">
        <h3 className="font-semibold text-sm">
          {title} <span className="text-muted font-normal">({items.length})</span>
        </h3>
        {canEdit && (
          <button onClick={() => setOpen((o) => !o)} className="text-xs text-primary hover:underline">
            {open ? "סגור" : addLabel}
          </button>
        )}
      </header>

      {items.length > 0 ? (
        <div className="divide-y divide-[var(--border)]">
          {items.map((it) => (
            <div key={it.id} className="px-4 py-2.5 flex items-start gap-3 text-sm">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5">
                {fields.map((f) => (
                  <div key={f.key} className="flex gap-1.5">
                    <span className="text-muted text-xs whitespace-nowrap">{f.label}:</span>
                    <span className="text-xs">{display(f, it[f.key])}</span>
                  </div>
                ))}
              </div>
              {canEdit && (
                <button
                  onClick={() => onDelete(it.id)}
                  disabled={pending}
                  className="text-xs text-[var(--red-fg)] hover:underline whitespace-nowrap"
                  data-action="delete"
                >
                  מחק
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="px-4 py-3 text-sm text-muted">אין עדיין רשומות.</p>
      )}

      {open && canEdit && (
        <form action={onAdd} className="px-4 py-3 border-t border-border bg-background flex flex-col gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {fields.map((f) => (
              <label key={f.key} className="flex flex-col gap-1">
                <span className="text-xs text-muted">
                  {f.label}
                  {f.required && " *"}
                </span>
                {f.type === "textarea" ? (
                  <textarea name={f.key} rows={2} className="text-sm border border-border rounded-lg px-2 py-1 bg-surface" />
                ) : f.type === "bool" ? (
                  <input type="checkbox" name={f.key} className="w-4 h-4 accent-[var(--primary)]" defaultChecked={kind === "modules"} />
                ) : f.type === "select" ? (
                  <select name={f.key} className="text-sm border border-border rounded-lg px-2 py-1 bg-surface">
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type === "date" ? "date" : "text"}
                    name={f.key}
                    className="text-sm border border-border rounded-lg px-2 py-1 bg-surface"
                  />
                )}
              </label>
            ))}
          </div>
          {error && <p className="text-sm text-[var(--red-fg)]">{error}</p>}
          <div>
            <button type="submit" disabled={pending} className="bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg px-4 py-1.5 disabled:opacity-60">
              {pending ? "שומר…" : "הוסף"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
