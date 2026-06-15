"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { findStep, type StepStatusValue } from "@/lib/lifecycle.config";
import { canApproveGate, canEditStep } from "@/lib/lifecycle";
import { performStepUpdate, performGateApproval } from "@/lib/lifecycle-ops";

const VALID_STEP_STATUS: StepStatusValue[] = ["pending", "in_progress", "done", "na"];

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function updateStepStatus(input: {
  customerId: string;
  stepKey: string;
  status: StepStatusValue;
}): Promise<ActionResult> {
  const user = await requireUser();

  const step = findStep(input.stepKey);
  if (!step) return { ok: false, error: "צעד לא מוכר" };
  if (!canEditStep(user.role, step.ownerRole)) {
    return { ok: false, error: "רק מנהל הפרויקט או בעל האחריות יכולים לעדכן צעד זה" };
  }
  if (!VALID_STEP_STATUS.includes(input.status)) {
    return { ok: false, error: "סטטוס לא תקין" };
  }

  const res = await performStepUpdate(input.customerId, input.stepKey, input.status, { id: user.id, name: user.name });
  if (res.ok) revalidatePath(`/customers/${input.customerId}`);
  return res;
}

export async function approveGate(input: {
  customerId: string;
  stageKey: string;
  comment?: string;
}): Promise<ActionResult> {
  const user = await requireUser();

  if (!canApproveGate(input.stageKey, user.role)) {
    return { ok: false, error: "התפקיד שלך אינו מורשה לאשר את שער המעבר" };
  }

  const res = await performGateApproval(input.customerId, input.stageKey, { id: user.id, name: user.name }, input.comment);
  if (res.ok) revalidatePath(`/customers/${input.customerId}`);
  return res;
}
