// Deteksi tempat aplikasi berjalan: Cloudflare Workers (online) atau Node.js (laptop / server biasa).
export const onWorkers = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

/** Hosting tanpa disk permanen: data wajib di Turso dan file wajib di R2. */
export const onServerlessHost = () => onWorkers() || !!process.env.AWS_LAMBDA_FUNCTION_NAME;

type Bindings = { DB?: import("./db").D1Like; FOTO?: R2Like; IMAGES?: ImagesLike; CRON_SECRET?: string };
export type R2Like = {
  put(key: string, value: ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
  get(key: string, options?: { range?: { offset: number; length?: number } }): Promise<{ arrayBuffer(): Promise<ArrayBuffer>; body?: ReadableStream<Uint8Array> } | null>;
  head(key: string): Promise<{ size: number } | null>;
  delete(key: string): Promise<void>;
};
export type ImagesLike = {
  info(stream: ReadableStream<Uint8Array>): Promise<{ format: string; width?: number; height?: number }>;
  input(stream: ReadableStream<Uint8Array>): {
    transform(t: Record<string, unknown>): { output(o: { format: string; quality?: number }): Promise<{ response(): Response }> };
  };
};

/** Binding Cloudflare (R2, Images) dari wrangler.jsonc; null bila tidak berjalan di Workers. */
export async function cloudflareBindings(): Promise<Bindings | null> {
  if (!onWorkers()) return null;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    return (await getCloudflareContext({ async: true })).env as Bindings;
  } catch {
    return null;
  }
}
