/**
 * pg-dev.mts — מפעיל Postgres מקומי (embedded-postgres) לפיתוח ול-E2E.
 * Postgres אמיתי, ללא התקנה/Docker. הרץ:  npm run db:dev  והשאר פתוח.
 * הנתונים נשמרים תחת .pgdata (gitignored).
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = "./.pgdata";
const PORT = 5433;
const DB_NAME = "tb_dev";

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: "postgres",
  password: "postgres",
  port: PORT,
  persistent: true,
  // קריטי בעברית: ברירת המחדל ב-Windows היא WIN1252 שאינה תומכת ב-UTF-8.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

const alreadyInitialised = existsSync(join(DATA_DIR, "PG_VERSION"));

if (!alreadyInitialised) {
  console.log("[pg-dev] initialising data dir...");
  await pg.initialise();
}

console.log("[pg-dev] starting Postgres on port " + PORT + "...");
await pg.start();

try {
  await pg.createDatabase(DB_NAME);
  console.log(`[pg-dev] created database "${DB_NAME}"`);
} catch {
  console.log(`[pg-dev] database "${DB_NAME}" already exists`);
}

console.log(`[pg-dev] READY — postgresql://postgres:postgres@localhost:${PORT}/${DB_NAME}`);
console.log("[pg-dev] leave this running. Ctrl+C to stop.");

async function shutdown() {
  console.log("\n[pg-dev] stopping...");
  try {
    await pg.stop();
  } finally {
    process.exit(0);
  }
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

// keep the process alive
setInterval(() => {}, 1 << 30);
