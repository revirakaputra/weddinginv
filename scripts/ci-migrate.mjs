// Dijalankan oleh "npm run build". Hanya di build Cloudflare (Workers Builds memberi WORKERS_CI=1):
// migration D1 yang belum jalan diterapkan ke database online sebelum situs dibuat dan di-deploy.
// Migration yang sudah jalan dilewati (dicatat wrangler di tabel d1_migrations), jadi aman dijalankan tiap build.
// Bila gagal, build berhenti: kode baru tidak di-deploy dan situs yang sedang jalan tidak tersentuh.
import { spawnSync } from "node:child_process";

if (process.env.WORKERS_CI !== "1") process.exit(0);

console.log("[migrate] Menerapkan migration D1 yang belum jalan ke database online…");
const run = spawnSync("npx", ["wrangler", "d1", "migrations", "apply", "DB", "--remote"], {
  stdio: "inherit",
  env: { ...process.env, CI: "true" },
});
if (run.status !== 0) {
  console.error(
    "[migrate] Migration gagal, jadi build dihentikan dan situs lama tetap jalan.\n" +
    "[migrate] Bila pesannya soal izin (authentication / not authorized), token build belum punya izin D1:\n" +
    "[migrate] My Profile > API Tokens > token build Workers > Edit > tambah Account · D1 · Edit, lalu ulangi build.",
  );
  process.exit(run.status ?? 1);
}
console.log("[migrate] Selesai.");
