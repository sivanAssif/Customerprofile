"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { STAGES, ROLE_LABELS, type Role, type StepStatusValue } from "@/lib/lifecycle.config";
import { canEditStep } from "@/lib/lifecycle";
import { updateStepStatus, approveGate } from "@/lib/actions/lifecycle";

const STEP_LABELS: Record<StepStatusValue, string> = {
  pending: "ממתין",
  in_progress: "בתהליך",
  done: "הושלם",
  na: "לא רלוונטי",
};

const SOURCE_LABELS: Record<string, string> = {
  procedure1: "נוהל 1",
  bridge: "גשר",
  procedure2: "נוהל 2",
};

export interface GateInfo {
  open: boolean;
  reasons: string[];
  blockingStepKeys: string[];
}

export function LifecycleTimeline({
  customerId,
  currentStageKey,
  stepStatus,
  gate,
  canApprove,
  userRole,
}: {
  customerId: string;
  currentStageKey: string;
  stepStatus: Record<string, StepStatusValue>;
  gate: GateInfo;
  canApprove: boolean;
  userRole: Role;
}) {
  const router = useRouter();
  const currentIndex = STAGES.find((s) => s.key === currentStageKey)?.index ?? 0;
  const [approveError, setApproveError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function setStep(stepKey: string, status: StepStatusValue) {
    startTransition(async () => {
      const res = await updateStepStatus({ customerId, stepKey, status });
      if (!res.ok) alert(res.error);
      router.refresh();
    });
  }

  function doApprove(stageKey: string) {
    setApproveError(null);
    startTransition(async () => {
      const res = await approveGate({ customerId, stageKey });
      if (!res.ok) setApproveError(res.error ?? "שגיאה");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {STAGES.map((stage) => {
        const state = stage.index < currentIndex ? "done" : stage.index === currentIndex ? "current" : "upcoming";
        const isCurrent = state === "current";
        return (
          <section
            key={stage.key}
            className={`bg-surface border rounded-xl overflow-hidden ${
              isCurrent ? "border-primary shadow-sm" : "border-border"
            } ${state === "upcoming" ? "opacity-70" : ""}`}
          >
            <header className="px-4 py-3 flex items-center gap-3 border-b border-border bg-background">
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  state === "done"
                    ? "bg-primary text-white"
                    : isCurrent
                      ? "bg-[var(--amber-bg)] text-[var(--amber-fg)] border border-[var(--amber-fg)]"
                      : "bg-[#ececea] text-muted"
                }`}
              >
                {state === "done" ? "✓" : stage.index + 1}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-sm">{stage.title}</h3>
                  <span className="text-[10px] text-muted border border-border rounded-full px-2 py-0.5">
                    {SOURCE_LABELS[stage.source]}
                  </span>
                  {isCurrent && <span className="pill pill-amber">שלב נוכחי</span>}
                  {state === "done" && <span className="pill pill-green">הושלם</span>}
                </div>
                {stage.subtitle && <p className="text-xs text-muted">{stage.subtitle}</p>}
              </div>
            </header>

            <div className="divide-y divide-[var(--border)]">
              {stage.steps.map((step) => {
                const status = stepStatus[step.key] ?? "pending";
                const editable = stage.index <= currentIndex && canEditStep(userRole, step.ownerRole);
                const isBlocking = gate.blockingStepKeys.includes(step.key);
                return (
                  <div key={step.key} data-testid={`step-${step.key}`} className="px-4 py-2.5 flex items-start gap-3 flex-wrap">
                    <div className="flex-1 min-w-[220px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm">{step.title}</span>
                        {step.required && <span className="pill pill-red">נדרש</span>}
                        {isCurrent && isBlocking && <span className="text-[11px] text-[var(--red-fg)]">חוסם מעבר</span>}
                      </div>
                      {step.note && <p className="text-xs text-muted mt-0.5">{step.note}</p>}
                      <p className="text-[11px] text-muted mt-0.5">אחראי: {ROLE_LABELS[step.ownerRole]}</p>
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {(["pending", "in_progress", "done", "na"] as StepStatusValue[]).map((s) => (
                        <button
                          key={s}
                          type="button"
                          disabled={!editable || pending}
                          onClick={() => setStep(step.key, s)}
                          className={`text-xs rounded-lg px-2 py-1 border transition-colors ${
                            status === s
                              ? s === "done"
                                ? "bg-[var(--green-bg)] text-[var(--green-fg)] border-[var(--green-fg)]"
                                : s === "na"
                                  ? "bg-[#eee] text-muted border-muted"
                                  : s === "in_progress"
                                    ? "bg-[var(--amber-bg)] text-[var(--amber-fg)] border-[var(--amber-fg)]"
                                    : "bg-background text-foreground border-foreground"
                              : "border-border text-muted hover:bg-background"
                          } disabled:opacity-40`}
                        >
                          {STEP_LABELS[s]}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Gate panel — current stage only */}
            {isCurrent && stage.gate && (
              <div className="px-4 py-3 border-t border-border bg-background">
                <div className="text-xs font-semibold text-muted mb-1">שער המעבר לשלב הבא</div>
                <p className="text-sm mb-2">{stage.gate.label}</p>
                {gate.open ? (
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="pill pill-green">מוכן למעבר</span>
                    {canApprove ? (
                      <button
                        onClick={() => doApprove(stage.key)}
                        disabled={pending}
                        className="bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg px-4 py-2 disabled:opacity-60"
                      >
                        {pending ? "מאשר…" : "אשר מעבר לשלב הבא"}
                      </button>
                    ) : (
                      <span className="text-sm text-muted">
                        ממתין לאישור: {stage.gate.approverRoles.map((r) => ROLE_LABELS[r]).join(" / ")}
                      </span>
                    )}
                  </div>
                ) : (
                  <div>
                    <span className="pill pill-amber">תנאי השער טרם הושלמו</span>
                    <ul className="mt-2 text-sm text-muted list-disc pr-5">
                      {gate.reasons.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {approveError && <p className="text-sm text-[var(--red-fg)] mt-2">{approveError}</p>}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
