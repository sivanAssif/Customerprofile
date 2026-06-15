/**
 * seed.mts — מאכלס משתמשים לפי תפקיד + לקוח דמו להדגמה.
 * הרץ:  npm run db:seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { ROLES, type Role } from "../src/lib/lifecycle.config.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEV_PASSWORD = process.env.DEV_USER_PASSWORD || "travel";

const USERS: { name: string; email: string; role: Role }[] = [
  { name: "סיון (מנהל פרויקט)", email: "pm@galor.com", role: "PM" },
  { name: "דנה (מוצר)", email: "product@galor.com", role: "PRODUCT" },
  { name: "אורי (פיתוח)", email: "dev@galor.com", role: "DEV" },
  { name: "מאיה (QA)", email: "qa@galor.com", role: "QA" },
  { name: "יוסי (תמיכה)", email: "support@galor.com", role: "SUPPORT" },
  { name: "רונית (CSM)", email: "csm@galor.com", role: "CSM" },
  { name: "הנהלה", email: "mgmt@galor.com", role: "MANAGEMENT" },
];

async function main() {
  console.log("[seed] hashing dev password...");
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10);

  for (const u of USERS) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash },
      create: { ...u, passwordHash },
    });
  }
  console.log(`[seed] ${USERS.length} users ready (password for all: "${DEV_PASSWORD}")`);

  // ודא שכל התפקידים מהקונפיג מיוצגים
  const missingRoles = ROLES.filter((r) => !USERS.some((u) => u.role === r));
  if (missingRoles.length) console.warn("[seed] roles without a user:", missingRoles);

  // לקוח דמו
  const demoName = "Magic Carpet Travel";
  const existing = await prisma.customer.findFirst({ where: { name: demoName } });
  if (!existing) {
    await prisma.customer.create({
      data: {
        name: demoName,
        accountId: "TB-DEMO-001",
        type: "מפעיל תיירות סיטונאי",
        csmName: "רונית (CSM)",
        currentStageKey: "prep",
      },
    });
    console.log(`[seed] created demo customer "${demoName}"`);
  } else {
    console.log(`[seed] demo customer "${demoName}" already exists`);
  }

  console.log("[seed] done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
