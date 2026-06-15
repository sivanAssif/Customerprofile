import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ENTITY_ORDER, ENTITIES } from "@/lib/modules.config";
import { listItems } from "@/lib/modules-ops";
import { DataSection, type DataItem } from "@/components/DataSection";

export default async function DataPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) notFound();

  const canEdit = user.role !== "MANAGEMENT";

  const sections = await Promise.all(
    ENTITY_ORDER.map(async (kind) => ({
      def: ENTITIES[kind],
      items: (await listItems(kind, id)) as unknown as DataItem[],
    })),
  );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-semibold">נתוני הלקוח</h2>
        <p className="text-sm text-muted">
          המידע כאן משותף לכל המחלקות ומזין את מסמך המעבר לתמיכה — אנשי קשר, מודולים, אינטגרציות, פיתוחים, תקלות, ידע ומדדים.
        </p>
      </div>
      {sections.map(({ def, items }) => (
        <DataSection
          key={def.kind}
          kind={def.kind}
          customerId={id}
          title={def.title}
          addLabel={def.addLabel}
          fields={def.fields}
          items={items}
          canEdit={canEdit}
        />
      ))}
    </div>
  );
}
