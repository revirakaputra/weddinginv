import { openDb } from "../src/lib/db";

async function main() {
  const db = await openDb();
  const rows = await db.all("SELECT name, applied_at FROM schema_migrations ORDER BY name");
  console.log("Migration selesai:", rows);
  db.close();
}
main().catch((e) => {
  console.error("Migration gagal:", e instanceof Error ? e.message : e);
  process.exit(1);
});
