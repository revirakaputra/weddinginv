// Membaca & mengecilkan foto unggahan menjadi WebP maks. 1800 px.
// Di Cloudflare Workers memakai binding Images (sharp tidak bisa berjalan di sana); di Node.js memakai sharp.
import { cloudflareBindings } from "./runtime";

export type ImageInfo = { format: string; width: number; height: number };

const stream = (buf: Buffer) => new Blob([new Uint8Array(buf)]).stream();
const short = (format: string) => format.replace(/^image\//, "").replace("jpg", "jpeg");

type Sharp = typeof import("sharp");
// webpackIgnore: sharp hanya dimuat saat berjalan di Node.js, tidak ikut dibundel untuk Cloudflare.
const loadSharp = async (): Promise<Sharp> => (await import(/* webpackIgnore: true */ "sharp" as string)).default;

export async function imageInfo(buf: Buffer): Promise<ImageInfo> {
  const images = (await cloudflareBindings())?.IMAGES;
  if (images) {
    const info = await images.info(stream(buf));
    return { format: short(info.format), width: info.width ?? 0, height: info.height ?? 0 };
  }
  const meta = await (await loadSharp())(buf).metadata();
  return { format: meta.format ?? "", width: meta.width ?? 0, height: meta.height ?? 0 };
}

export async function toWebp(buf: Buffer): Promise<Buffer> {
  const images = (await cloudflareBindings())?.IMAGES;
  if (images) {
    const result = await images.input(stream(buf))
      .transform({ width: 1800, height: 1800, fit: "scale-down" })
      .output({ format: "image/webp", quality: 82 });
    return Buffer.from(await result.response().arrayBuffer());
  }
  const sharp = await loadSharp();
  return sharp(buf).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}
