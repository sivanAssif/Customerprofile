import { prisma } from "./db";
import type { LifecycleContext, EntryStatus } from "./lifecycle";
import type { StepStatusValue } from "./lifecycle.config";

export function daysSince(date: Date | null | undefined): number | null {
  if (!date) return null;
  const ms = Date.now() - new Date(date).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

/** בונה את ה-LifecycleContext (קלט לחישובי השערים) ממצב הלקוח ב-DB */
export async function buildContext(customerId: string): Promise<LifecycleContext> {
  const [steps, entries, customer, handover] = await Promise.all([
    prisma.stepState.findMany({ where: { customerId } }),
    prisma.processMapEntry.findMany({ where: { customerId } }),
    prisma.customer.findUnique({ where: { id: customerId } }),
    prisma.handover.findUnique({ where: { customerId } }),
  ]);

  const stepStatus: Record<string, StepStatusValue> = {};
  for (const s of steps) stepStatus[s.stepKey] = s.status as StepStatusValue;

  const processMap: Record<string, { value: string | null; status: EntryStatus }> = {};
  for (const e of entries) processMap[e.fieldKey] = { value: e.value, status: e.status as EntryStatus };

  return {
    stepStatus,
    processMap,
    daysSinceGoLive: daysSince(customer?.goLiveDate),
    handoverSignedOff: !!handover?.signoffByPm && !!handover?.signoffBySupport,
  };
}
