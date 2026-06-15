"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { setHandoverFlag, performSignoff } from "@/lib/handover-ops";

export interface HandoverActionResult {
  ok: boolean;
  error?: string;
}

export async function toggleHandoverFlag(
  customerId: string,
  field: string,
  value: boolean,
): Promise<HandoverActionResult> {
  const user = await requireUser();
  if (user.role !== "PM" && user.role !== "SUPPORT") {
    return { ok: false, error: "רק מנהל פרויקט או תמיכה יכולים לעדכן תנאי מעבר" };
  }
  const res = await setHandoverFlag(customerId, field, value, { id: user.id, name: user.name });
  if (res.ok) revalidatePath(`/customers/${customerId}`);
  return res;
}

export async function signoffHandover(customerId: string, which: "pm" | "support"): Promise<HandoverActionResult> {
  const user = await requireUser();
  if (which === "pm" && user.role !== "PM") return { ok: false, error: "רק מנהל הפרויקט יכול לחתום בשם PM" };
  if (which === "support" && user.role !== "SUPPORT") return { ok: false, error: "רק התמיכה יכולה לחתום בשם התמיכה" };

  const res = await performSignoff(customerId, which, { id: user.id, name: user.name });
  if (res.ok) revalidatePath(`/customers/${customerId}`);
  return res;
}
