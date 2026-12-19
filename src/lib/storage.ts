// Penyimpanan foto & musik, dipilih berurutan:
//  1. Binding R2 "FOTO" dari wrangler.jsonc saat berjalan di Cloudflare Workers (tanpa kunci akses).
//  2. R2 lewat API S3 bila R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, dan R2_BUCKET terisi.
//  3. Disk lokal (development).
import fs from "fs/promises";
import path from "path";
import { AwsClient } from "aws4fetch";
import { cloudflareBindings, onServerlessHost } from "./runtime";

const r2 = () => {
  const { R2_ACCOUNT_ID: acc, R2_ACCESS_KEY_ID: key, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = process.env;
  if (!acc || !key || !secret || !bucket) return null;
  return {
    client: new AwsClient({ accessKeyId: key, secretAccessKey: secret, service: "s3", region: "auto" }),
    base: `https://${acc}.r2.cloudflarestorage.com/${bucket}`,
  };
};

export const usingR2 = () => r2() !== null;

export function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads"));
}

function localPath(key: string) {
  const abs = path.resolve(uploadDir(), key);
  if (!abs.startsWith(uploadDir() + path.sep)) throw new Error("Lokasi file tidak valid.");
  return abs;
}

/** Hosting serverless tidak punya disk permanen, jadi foto wajib disimpan di R2. */
function assertPersistent() {
  if (onServerlessHost()) throw new Error("R2 belum dikonfigurasi: buat bucket R2 dan hubungkan sebagai binding FOTO di wrangler.jsonc.");
}

const bucket = async () => (await cloudflareBindings())?.FOTO ?? null;

const url = (base: string, key: string) => `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;

export async function putObject(key: string, body: Buffer, contentType: string) {
  const b = await bucket();
  if (b) {
    await b.put(key, new Uint8Array(body), { httpMetadata: { contentType } });
    return;
  }
  const s = r2();
  if (s) {
    const res = await s.client.fetch(url(s.base, key), { method: "PUT", body: new Uint8Array(body), headers: { "Content-Type": contentType } });
    if (!res.ok) throw new Error(`Unggah ke R2 gagal (${res.status}).`);
    return;
  }
  assertPersistent();
  const abs = localPath(key);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, body);
}

export async function deleteObject(key: string) {
  const b = await bucket();
  if (b) {
    await b.delete(key).catch(() => {});
    return;
  }
  const s = r2();
  if (s) {
    await s.client.fetch(url(s.base, key), { method: "DELETE" }).catch(() => {});
    return;
  }
  await fs.rm(localPath(key), { force: true }).catch(() => {});
}

export async function readObject(key: string): Promise<Buffer | null> {
  const b = await bucket();
  if (b) {
    const obj = await b.get(key);
    return obj ? Buffer.from(await obj.arrayBuffer()) : null;
  }
  const s = r2();
  if (s) {
    const res = await s.client.fetch(url(s.base, key));
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  }
  return fs.readFile(localPath(key)).catch(() => null);
}

/**
 * Link unduh R2 bertanda tangan yang berlaku singkat. Browser mengambil foto langsung dari R2,
 * sehingga tidak memakai kuota bandwidth hosting. Bucket tetap privat.
 */
export async function signedUrl(key: string, seconds = 600): Promise<string | null> {
  // Dengan binding, file dikirim lewat Worker (bandwidth Workers gratis); link bertanda tangan butuh kunci S3.
  if (await bucket()) return null;
  const s = r2();
  if (!s) return null;
  const u = new URL(url(s.base, key));
  u.searchParams.set("X-Amz-Expires", String(seconds));
  const signed = await s.client.sign(u.toString(), { method: "GET", aws: { signQuery: true } });
  return signed.url;
}
