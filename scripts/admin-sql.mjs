// Membuat file SQL akun penjual pertama untuk database D1 di Cloudflare.
// Hanya memakai Node.js bawaan (tanpa tsx, tanpa database lokal), jadi cepat dan aman di Windows.
//
// Pemakaian (dari folder repo, juga di PowerShell):
//   node scripts/admin-sql.mjs email@domain.com "KataSandiKuat" "Nama Penjual"
//   npm run admin:sql -- email@domain.com "KataSandiKuat" "Nama Penjual"
// lalu:
//   npx wrangler d1 execute DB --remote --file=admin.sql   (hapus admin.sql setelahnya)
//
// File admin.sql selalu ditulis di folder utama repo, dari folder mana pun perintah dijalankan.
// Format hash sama dengan hashPassword() di src/lib/util.ts.
import crypto from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const usage = () => {
  console.error("");
  console.error("Pemakaian:");
  console.error('  node scripts/admin-sql.mjs email@domain.com "KataSandiMin8Karakter" "Nama Penjual"');
  console.error("");
};

// Abaikan "--" yang kadang ikut terkirim dari npm atau PowerShell.
const args = process.argv.slice(2).filter((a) => a !== "--");
const [email = "", password = "", ...nameParts] = args;
const name = nameParts.join(" ").trim();

const problems = [];
if (!email) problems.push("Email belum diisi.");
else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) problems.push(`"${email}" bukan alamat email yang valid.`);
if (!password) problems.push("Kata sandi belum diisi.");
else if (password.length < 8) problems.push("Kata sandi minimal 8 karakter.");
if (!name) problems.push("Nama penjual belum diisi.");
if (problems.length) {
  console.error("Gagal: admin.sql TIDAK dibuat.");
  for (const p of problems) console.error(`- ${p}`);
  usage();
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const hash = `scrypt$${salt.toString("hex")}$${crypto.scryptSync(password, salt, 64).toString("hex")}`;
const q = (v) => `'${String(v).replace(/'/g, "''")}'`;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "admin.sql");
writeFileSync(
  out,
  `INSERT INTO users (id, email, name, role, password_hash) VALUES (${q(crypto.randomUUID())}, ${q(email.trim())}, ${q(name)}, 'admin', ${q(hash)})\n` +
    `ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name WHERE users.role = 'admin';\n`,
);
console.log(`Berhasil: akun penjual ${email.trim()} (${name}) disiapkan di`);
console.log(`  ${out}`);
console.log("");
console.log("Langkah berikutnya (dari folder repo):");
console.log("  npx wrangler d1 execute DB --remote --file=admin.sql");
console.log("lalu hapus admin.sql.");
