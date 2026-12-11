// Pemakaian: npm run admin:create -- email@domain.com "KataSandiKuat" "Nama Penjual"
// Memakai DATABASE_URL di .env.local (lokal atau Turso).
import { openDb } from "../src/lib/db";
import { createAdmin } from "../src/lib/services";

async function main() {
  const [email, password, name = "Penjual"] = process.argv.slice(2);
  if (!email || !password) {
    console.error('Pemakaian: npm run admin:create -- email@domain.com "KataSandiMin8Karakter" "Nama"');
    process.exit(1);
  }
  const db = await openDb();
  try {
    await createAdmin(db, email, name, password);
    console.log(`Akun penjual siap: ${email}. Masuk di /masuk.`);
  } finally {
    db.close();
  }
}
main().catch((e) => {
  console.error("Gagal:", e instanceof Error ? e.message : e);
  process.exit(1);
});
