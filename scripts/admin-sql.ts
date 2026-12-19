// Membuat file SQL akun penjual pertama untuk database D1 di Cloudflare.
// Pemakaian: npm run admin:sql -- email@domain.com "KataSandiKuat" "Nama Penjual"
// lalu      : npx wrangler d1 execute DB --remote --file=admin.sql   (hapus admin.sql setelahnya)
import { writeFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { Database, migrate } from "../src/lib/db";
import { createAdmin } from "../src/lib/services";

const q = (v: unknown) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

async function main() {
  const [email, password, name = "Penjual"] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Pemakaian: npm run admin:sql -- email@domain.com "KataSandiMin8Karakter" "Nama"');
    process.exit(1);
  }
  // Kata sandi di-hash dengan fungsi yang sama seperti aplikasi, di database sementara di memori.
  const db = new Database(createClient({ url: ":memory:" }));
  await migrate(db);
  const id = await createAdmin(db, email, name, password);
  const user = (await db.get<Record<string, unknown>>("SELECT id, email, name, role, password_hash FROM users WHERE id = ?", id))!;
  const cols = Object.keys(user);
  writeFileSync("admin.sql",
    `INSERT INTO users (${cols.join(", ")}) VALUES (${cols.map((c) => q(user[c])).join(", ")})\n` +
    `ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name WHERE users.role = 'admin';\n`);
  db.close();
  console.log("admin.sql dibuat. Jalankan: npx wrangler d1 execute DB --remote --file=admin.sql, lalu hapus admin.sql.");
}
main().catch((e) => {
  console.error("Gagal:", e instanceof Error ? e.message : e);
  process.exit(1);
});
