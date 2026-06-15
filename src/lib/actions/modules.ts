"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { performAddItem, performDeleteItem } from "@/lib/modules-ops";

export interface ModActionResult {
  ok: boolean;
  error?: string;
}

export async function addItem(
  kind: string,
  customerId: string,
  input: Record<string, unknown>,
): Promise<ModActionResult> {
  const user = await requireUser();
  if (user.role === "MANAGEMENT") return { ok: false, error: "להנהלה אין הרשאת עריכה" };
  const res = await performAddItem(kind, customerId, input, { id: user.id, name: user.name });
  if (res.ok) revalidatePath(`/customers/${customerId}`);
  return { ok: res.ok, error: res.error };
}

export async function deleteItem(kind: string, customerId: string, id: string): Promise<ModActionResult> {
  const user = await requireUser();
  if (user.role === "MANAGEMENT") return { ok: false, error: "להנהלה אין הרשאת עריכה" };
  const res = await performDeleteItem(kind, customerId, id, { id: user.id, name: user.name });
  if (res.ok) revalidatePath(`/customers/${customerId}`);
  return { ok: res.ok, error: res.error };
}
