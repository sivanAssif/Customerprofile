"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { findField } from "@/lib/lifecycle.config";
import type { EntryStatus } from "@/lib/lifecycle";

const VALID_STATUS: EntryStatus[] = ["pending", "confirmed", "na"];

export interface SaveEntryResult {
  ok: boolean;
  error?: string;
}

/** שמירת/עדכון ערך בודד במפת התהליכים (value ו/או status ו/או note) */
export async function saveProcessMapEntry(input: {
  customerId: string;
  fieldKey: string;
  value?: string | null;
  status?: EntryStatus;
  note?: string | null;
}): Promise<SaveEntryResult> {
  const user = await requireUser();

  const field = findField(input.fieldKey);
  if (!field) return { ok: false, error: "שדה לא מוכר" };

  const status = input.status && VALID_STATUS.includes(input.status) ? input.status : undefined;

  const data: { value?: string | null; status?: EntryStatus; note?: string | null } = {};
  if (input.value !== undefined) data.value = input.value;
  if (status !== undefined) data.status = status;
  if (input.note !== undefined) data.note = input.note;

  await prisma.processMapEntry.upsert({
    where: { customerId_fieldKey: { customerId: input.customerId, fieldKey: input.fieldKey } },
    update: data,
    create: {
      customerId: input.customerId,
      fieldKey: input.fieldKey,
      value: input.value ?? null,
      status: status ?? "pending",
      note: input.note ?? null,
    },
  });

  await prisma.auditLog.create({
    data: {
      customerId: input.customerId,
      actorId: user.id,
      actorName: user.name,
      action: "updated_process_map",
      entity: "process_map",
      detail: `${field.label}${status ? ` → ${status}` : ""}`,
    },
  });

  revalidatePath(`/customers/${input.customerId}`);
  return { ok: true };
}
