/**
 * modules-ops.ts — פעולות DB למודולים התומכים (ללא auth/Next). נבדק ב-integration.
 */
import { prisma } from "./db";
import { ENTITIES, isModuleKind, type ModFieldDef, type ModuleKind } from "./modules.config";

interface Crud {
  create: (a: { data: Record<string, unknown> }) => Promise<{ id: string }>;
  deleteMany: (a: { where: { id: string; customerId: string } }) => Promise<{ count: number }>;
  findMany: (a: { where: { customerId: string }; orderBy?: unknown }) => Promise<Record<string, unknown>[]>;
}

function delegate(kind: ModuleKind): Crud {
  switch (kind) {
    case "contacts":
      return prisma.contact as unknown as Crud;
    case "integrations":
      return prisma.integration as unknown as Crud;
    case "modules":
      return prisma.moduleItem as unknown as Crud;
    case "developments":
      return prisma.development as unknown as Crud;
    case "issues":
      return prisma.issue as unknown as Crud;
    case "knowledge":
      return prisma.knowledgeAsset as unknown as Crud;
    case "kpis":
      return prisma.kpi as unknown as Crud;
    case "meetings":
      return prisma.meeting as unknown as Crud;
  }
}

function coerce(field: ModFieldDef, raw: unknown): unknown {
  if (field.type === "bool") return raw === true || raw === "true" || raw === "on" || raw === "1";
  if (field.type === "date") {
    if (!raw) return null;
    const d = new Date(String(raw));
    return isNaN(d.getTime()) ? null : d;
  }
  const s = typeof raw === "string" ? raw.trim() : raw;
  return s === "" || s === undefined ? null : s;
}

export interface ModOpResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export async function performAddItem(
  kind: string,
  customerId: string,
  input: Record<string, unknown>,
  actor: { id?: string; name?: string } = {},
): Promise<ModOpResult> {
  if (!isModuleKind(kind)) return { ok: false, error: "סוג לא מוכר" };
  const def = ENTITIES[kind];
  const data: Record<string, unknown> = { customerId };

  for (const f of def.fields) {
    const v = coerce(f, input[f.key]);
    if (f.required && (v === null || v === "")) {
      return { ok: false, error: `${f.label} חובה` };
    }
    data[f.key] = v;
  }

  if (kind === "modules") {
    data.moduleKey = (data.label as string) ?? "module";
    // אם לא צוין במפורש — נשען על ברירת המחדל של ה-DB (active = true)
    if (input.active === undefined) delete data.active;
  }
  if (kind === "knowledge" && !data.type) data.type = "GUIDE";

  const created = await delegate(kind).create({ data });
  await prisma.auditLog.create({
    data: { customerId, actorId: actor.id ?? null, actorName: actor.name ?? null, action: `added_${kind}`, entity: kind },
  });
  return { ok: true, id: created.id };
}

export async function performDeleteItem(
  kind: string,
  customerId: string,
  id: string,
  actor: { id?: string; name?: string } = {},
): Promise<ModOpResult> {
  if (!isModuleKind(kind)) return { ok: false, error: "סוג לא מוכר" };
  const res = await delegate(kind).deleteMany({ where: { id, customerId } });
  if (res.count === 0) return { ok: false, error: "פריט לא נמצא" };
  await prisma.auditLog.create({
    data: { customerId, actorId: actor.id ?? null, actorName: actor.name ?? null, action: `deleted_${kind}`, entity: kind },
  });
  return { ok: true };
}

export async function listItems(kind: ModuleKind, customerId: string): Promise<Record<string, unknown>[]> {
  return delegate(kind).findMany({ where: { customerId }, orderBy: { createdAt: "asc" } });
}
