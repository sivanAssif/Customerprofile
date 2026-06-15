"use client";

import { useState, useTransition } from "react";
import { PROCESS_MAP, ROLE_LABELS, type FieldDef } from "@/lib/lifecycle.config";
import type { EntryStatus } from "@/lib/lifecycle";
import { saveProcessMapEntry } from "@/lib/actions/process-map";

export interface EntryValue {
  value: string | null;
  status: EntryStatus;
  note?: string | null;
}

type EntryMap = Record<string, EntryValue>;

const STATUS_LABELS: Record<EntryStatus, string> = {
  pending: "ממתין",
  confirmed: "מאושר",
  na: "לא רלוונטי",
};

export function ProcessMapEditor({
  customerId,
  entries,
  canEdit,
}: {
  customerId: string;
  entries: EntryMap;
  canEdit: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      {PROCESS_MAP.map((group) => (
        <section key={group.key} className="bg-surface border border-border rounded-xl overflow-hidden">
          <header className="px-4 py-2.5 bg-background border-b border-border">
            <h3 className="font-semibold text-sm">{group.title}</h3>
          </header>
          <div className="divide-y divide-[var(--border)]">
            {group.fields.map((field) => (
              <FieldRow
                key={field.key}
                customerId={customerId}
                field={field}
                entry={entries[field.key]}
                canEdit={canEdit}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function parseMulti(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return raw.split(",").map((s) => s.trim()).filter(Boolean);
  }
}

function FieldRow({
  customerId,
  field,
  entry,
  canEdit,
}: {
  customerId: string;
  field: FieldDef;
  entry: EntryValue | undefined;
  canEdit: boolean;
}) {
  const [value, setValue] = useState<string | null>(entry?.value ?? null);
  const [status, setStatus] = useState<EntryStatus>(entry?.status ?? "pending");
  const [note, setNote] = useState<string>(entry?.note ?? "");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [, startTransition] = useTransition();

  function persist(patch: { value?: string | null; status?: EntryStatus; note?: string | null }) {
    if (!canEdit) return;
    setSaved("saving");
    startTransition(async () => {
      await saveProcessMapEntry({ customerId, fieldKey: field.key, ...patch });
      setSaved("saved");
      setTimeout(() => setSaved("idle"), 1200);
    });
  }

  function setVal(v: string | null) {
    setValue(v);
    persist({ value: v });
  }

  function toggleMulti(optValue: string) {
    const cur = parseMulti(value);
    const next = cur.includes(optValue) ? cur.filter((x) => x !== optValue) : [...cur, optValue];
    setVal(JSON.stringify(next));
  }

  const multi = parseMulti(value);

  return (
    <div className="px-4 py-3" data-testid={`field-${field.key}`}>
      <div className="flex items-start gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{field.label}</span>
            {field.required && <span className="pill pill-red">נדרש</span>}
          </div>
          {field.note && <p className="text-xs text-muted mt-0.5">{field.note}</p>}
          <p className="text-[11px] text-muted mt-0.5">אחראי: {ROLE_LABELS[field.ownerRole]}</p>
        </div>

        {/* status control */}
        <div className="flex gap-1" role="group" aria-label="סטטוס">
          {(["pending", "confirmed", "na"] as EntryStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              disabled={!canEdit}
              onClick={() => {
                setStatus(s);
                persist({ status: s });
              }}
              className={`text-xs rounded-lg px-2.5 py-1 border transition-colors ${
                status === s
                  ? s === "confirmed"
                    ? "bg-[var(--green-bg)] text-[var(--green-fg)] border-[var(--green-fg)]"
                    : s === "na"
                      ? "bg-[#eee] text-muted border-muted"
                      : "bg-[var(--amber-bg)] text-[var(--amber-fg)] border-[var(--amber-fg)]"
                  : "border-border text-muted hover:bg-background"
              } disabled:opacity-50`}
            >
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      {/* value input by type */}
      <div className="mt-2">
        {field.type === "text" && (
          <input
            data-field={field.key}
            disabled={!canEdit}
            defaultValue={value ?? ""}
            onBlur={(e) => setVal(e.target.value)}
            placeholder={field.placeholder}
            className="w-full text-sm border border-border rounded-lg px-3 py-1.5 bg-[#fafaf8]"
          />
        )}
        {field.type === "textarea" && (
          <textarea
            data-field={field.key}
            disabled={!canEdit}
            defaultValue={value ?? ""}
            onBlur={(e) => setVal(e.target.value)}
            placeholder={field.placeholder}
            rows={2}
            className="w-full text-sm border border-border rounded-lg px-3 py-1.5 bg-[#fafaf8] resize-y"
          />
        )}
        {(field.type === "select" || field.type === "yesno") && (
          <select
            data-field={field.key}
            disabled={!canEdit}
            value={value ?? ""}
            onChange={(e) => setVal(e.target.value || null)}
            className="text-sm border border-border rounded-lg px-3 py-1.5 bg-[#fafaf8] min-w-[160px]"
          >
            <option value="">— בחר —</option>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        {field.type === "multiselect" && (
          <div className="flex flex-wrap gap-1.5">
            {field.options?.map((o) => {
              const on = multi.includes(o.value);
              return (
                <button
                  key={o.value}
                  type="button"
                  disabled={!canEdit}
                  onClick={() => toggleMulti(o.value)}
                  className={`text-xs rounded-full px-3 py-1 border ${
                    on ? "bg-primary text-white border-primary" : "border-border text-muted hover:bg-background"
                  } disabled:opacity-50`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {saved !== "idle" && (
        <span className="text-[11px] text-muted mt-1 inline-block">
          {saved === "saving" ? "שומר…" : "נשמר ✓"}
        </span>
      )}
    </div>
  );
}
