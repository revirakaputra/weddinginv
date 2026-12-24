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

/**
 * Sebagian isi file (untuk video: Safari dan Chrome memutar video lewat permintaan Range).
 * end inklusif; null = sampai akhir. Mengembalikan null bila file tidak ada.
 */
export async function readObjectRange(key: string, start: number, end: number | null): Promise<{ body: Uint8Array<ArrayBuffer> | ReadableStream<Uint8Array>; length: number; size: number; start: number; end: number } | null> {
  const b = await bucket();
  if (b) {
    const head = await b.head(key);
    if (!head) return null;
    const size = head.size;
    const last = Math.min(end ?? size - 1, size - 1);
    if (start > last) return { body: new Uint8Array(0), length: 0, size, start, end: last };
    const obj = await b.get(key, { range: { offset: start, length: last - start + 1 } });
    if (!obj) return null;
    // Dialirkan langsung dari R2 tanpa disalin ke memori Worker.
    return { body: obj.body ?? new Uint8Array(await obj.arrayBuffer()), length: last - start + 1, size, start, end: last };
  }
  const s = r2();
  if (s) {
    const res = await s.client.fetch(url(s.base, key), { headers: { Range: `bytes=${start}-${end ?? ""}` } });
    if (!res.ok) return null;
    const cr = /\/(\d+)$/.exec(res.headers.get("content-range") ?? "");
    const body = new Uint8Array(await res.arrayBuffer());
    const size = cr ? Number(cr[1]) : body.length;
    return { body, length: body.length, size, start, end: start + body.length - 1 };
  }
  const fh = await fs.open(localPath(key), "r").catch(() => null);
  if (!fh) return null;
  try {
    const size = (await fh.stat()).size;
    const last = Math.min(end ?? size - 1, size - 1);
    if (start > last) return { body: new Uint8Array(0), length: 0, size, start, end: last };
    const body = new Uint8Array(last - start + 1);
    await fh.read(body, 0, body.length, start);
    return { body, length: body.length, size, start, end: last };
  } finally {
    await fh.close();
  }
}
