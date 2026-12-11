// Menghapus database & foto LOKAL (khusus development). Tidak menyentuh Turso/R2.
import fs from "fs";
import path from "path";
if (process.env.NODE_ENV === "production") {
  console.error("Ditolak: db:reset tidak boleh dijalankan di production.");
  process.exit(1);
}
const url = process.env.DATABASE_URL || "file:data/undangan.db";
if (!url.startsWith("file:")) {
  console.error("Ditolak: db:reset hanya untuk database lokal (DATABASE_URL=file:...).");
  process.exit(1);
}
const dbPath = path.resolve(url.slice(5));
for (const f of [dbPath, dbPath + "-wal", dbPath + "-shm"]) fs.rmSync(f, { force: true });
fs.rmSync(path.resolve(process.env.UPLOAD_DIR || "data/uploads"), { recursive: true, force: true });
console.log("Database dan foto lokal dihapus. Jalankan: npm run db:migrate && npm run db:seed");
