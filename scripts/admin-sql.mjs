// Membuat file SQL akun penjual pertama untuk database D1 di Cloudflare.
// Hanya memakai Node.js bawaan (tanpa tsx, tanpa database lokal), jadi cepat dan aman di Windows.
// Pemakaian: npm run admin:sql -- email@domain.com "KataSandiKuat" "Nama Penjual"
// lalu      : npx wrangler d1 execute DB --remote --file=admin.sql   (hapus admin.sql setelahnya)
// Format hash sama dengan hashPassword() di src/lib/util.ts.
import crypto from "node:crypto";
import { writeFileSync } from "node:fs";

const [email = "", password = "", name = "Penjual"] = process.argv.slice(2);
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || password.length < 8) {
  console.error('Pemakaian: npm run admin:sql -- email@domain.com "KataSandiMin8Karakter" "Nama"');
  console.error("Email harus valid dan kata sandi minimal 8 karakter.");
  process.exit(1);
}
const salt = crypto.randomBytes(16);
const hash = `scrypt$${salt.toString("hex")}$${crypto.scryptSync(password, salt, 64).toString("hex")}`;
const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
writeFileSync(
  "admin.sql",
  `INSERT INTO users (id, email, name, role, password_hash) VALUES (${q(crypto.randomUUID())}, ${q(email.trim())}, ${q(name)}, 'admin', ${q(hash)})\n` +
    `ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name WHERE users.role = 'admin';\n`,
);
console.log("admin.sql dibuat. Jalankan: npx wrangler d1 execute DB --remote --file=admin.sql, lalu hapus admin.sql.");
