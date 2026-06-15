"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const createSchema = z.object({
  name: z.string().trim().min(1, "שם הלקוח חובה"),
  accountId: z.string().trim().optional(),
  type: z.string().trim().optional(),
});

export interface CreateCustomerState {
  error?: string;
}

export async function createCustomer(
  _prev: CreateCustomerState,
  formData: FormData,
): Promise<CreateCustomerState> {
  const user = await requireUser();

  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    accountId: formData.get("accountId") || undefined,
    type: formData.get("type") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "קלט לא תקין" };
  }

  const customer = await prisma.customer.create({
    data: {
      name: parsed.data.name,
      accountId: parsed.data.accountId,
      type: parsed.data.type,
      currentStageKey: "prep",
      stageProgress: {
        create: { stageKey: "prep", status: "in_progress", startedAt: new Date() },
      },
      auditLogs: {
        create: {
          actorId: user.id,
          actorName: user.name,
          action: "created_customer",
          entity: "customer",
          detail: parsed.data.name,
        },
      },
    },
  });

  revalidatePath("/");
  redirect(`/customers/${customer.id}`);
}
