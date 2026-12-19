// Koneksi database. SQL-nya sama persis di semua tempat:
//   Lokal (laptop)      : file SQLite lewat libSQL, DATABASE_URL=file:data/undangan.db
//   Cloudflare Workers  : D1 lewat binding "DB" di wrangler.jsonc (tanpa URL atau token)
//   Server lain (opsi)  : Turso, DATABASE_URL=libsql://...  + DATABASE_AUTH_TOKEN=...
import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from "@libsql/client";
import fs from "fs";
import { cloudflareBindings, onServerlessHost, onWorkers } from "./runtime";
import path from "path";

type Arg = string | number | null | boolean | bigint | Uint8Array | undefined;
type Row = Record<string, unknown>;

/** Cara menjalankan SQL; dipenuhi oleh libSQL (dan transaksinya) maupun D1. */
interface Exec {
  all(sql: string, args: Arg[]): Promise<Row[]>;
  run(sql: string, args: Arg[]): Promise<number>;
  multi(sql: string): Promise<void>;
}

const clean = (args: Arg[]) => args.map((a) => (a === undefined ? null : a)) as InArgs;
function rows(rs: ResultSet): Row[] {
  return rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));
}
const libsqlExec = (ex: Client | Transaction): Exec => ({
  all: async (sql, args) => rows(await ex.execute({ sql, args: clean(args) })),
  run: async (sql, args) => (await ex.execute({ sql, args: clean(args) })).rowsAffected,
  multi: (sql) => ex.executeMultiple(sql),
});

/** Bagian kecil dari API binding D1 yang dipakai di sini. */
export type D1Like = {
  prepare(sql: string): { bind(...values: unknown[]): { all<T>(): Promise<{ results: T[] }>; run(): Promise<{ meta: { changes: number } }> } };
  exec(sql: string): Promise<unknown>;
};
// D1 tidak menerima boolean, bigint, atau undefined sebagai parameter.
const d1Args = (args: Arg[]) => args.map((a) => (a === undefined ? null : typeof a === "boolean" ? Number(a) : typeof a === "bigint" ? Number(a) : a));
const d1Exec = (d1: D1Like): Exec => ({
  all: async (sql, args) => (await d1.prepare(sql).bind(...d1Args(args)).all<Row>()).results,
  run: async (sql, args) => (await d1.prepare(sql).bind(...d1Args(args)).run()).meta.changes,
  multi: async (sql) => { await d1.exec(sql); },
});

const isBusy = (e: unknown) => e instanceof Error && /SQLITE_BUSY|database is locked/i.test(`${(e as { code?: string }).code ?? ""} ${e.message}`);

/** Antarmuka kecil yang dipakai seluruh aplikasi (dan bisa dipakai di dalam transaksi). */
export class Db {
  constructor(protected ex: Exec) {}
  async all<T>(sql: string, ...args: Arg[]): Promise<T[]> {
    return (await this.ex.all(sql, args)) as T[];
  }
  async get<T>(sql: string, ...args: Arg[]): Promise<T | undefined> {
    return (await this.all<T>(sql, ...args))[0];
  }
  async run(sql: string, ...args: Arg[]): Promise<{ changes: number }> {
    return { changes: await this.ex.run(sql, args) };
  }
  async exec(sql: string) {
    await this.ex.multi(sql);
  }
}

/**
 * Koneksi utama. tx() menjalankan fungsi sebagai satu transaksi tulis.
 * libSQL: transaksi sungguhan (BEGIN IMMEDIATE), semua atau tidak sama sekali.
 * D1: D1 tidak punya transaksi interaktif, jadi perintah dijalankan berurutan (diantrekan dalam satu Worker).
 *     Batasan data penting tetap dijaga database sendiri: trigger kuota, indeks unik, dan UPDATE bersyarat.
 */
export class Database extends Db {
  readonly client: Client | null;
  private readonly d1: boolean;
  constructor(source: Client | D1Like) {
    const isD1 = "prepare" in source;
    super(isD1 ? d1Exec(source as D1Like) : libsqlExec(source as Client));
    this.client = isD1 ? null : (source as Client);
    this.d1 = isD1;
  }
  /** Penulisan tunggal di luar transaksi juga ikut antrean, agar tidak bentrok dengan transaksi yang sedang berjalan. */
  override async run(sql: string, ...args: Arg[]) {
    return this.tx((t) => t.run(sql, ...args));
  }

  private queue: Promise<unknown> = Promise.resolve();

  /**
   * Transaksi tulis. Dalam satu proses, transaksi diantrekan agar tidak saling mengunci file SQLite;
   * bila database tetap sibuk (mis. beberapa server ke Turso), seluruh transaksi diulang dengan jeda singkat.
   */
  async tx<T>(fn: (t: Db) => Promise<T>): Promise<T> {
    const run = async () => {
      if (this.d1) return fn(new Db(this.ex));
      for (let attempt = 0; ; attempt++) {
        try {
          return await this.once(fn);
        } catch (e) {
          if (!isBusy(e) || attempt >= 6) throw e;
          await new Promise((r) => setTimeout(r, 20 * 2 ** attempt + Math.random() * 20));
        }
      }
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => {});
    return p;
  }

  private async once<T>(fn: (t: Db) => Promise<T>): Promise<T> {
    const t = await this.client!.transaction("write");
    try {
      const out = await fn(new Db(libsqlExec(t)));
      await t.commit();
      return out;
    } catch (e) {
      await t.rollback().catch(() => {});
      throw e;
    } finally {
      t.close();
    }
  }
  close() {
    this.client?.close();
  }
}

export async function migrate(db: Database) {
  await db.run(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`);
  const dir = path.join(process.cwd(), "db", "migrations");
  // Di Cloudflare tidak ada folder migration; D1 di-migrate dengan `wrangler d1 migrations apply` (npm run cf:migrate).
  if (onWorkers() || !fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const done = new Set((await db.all<{ name: string }>("SELECT name FROM schema_migrations")).map((r) => r.name));
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    await db.tx(async (t) => {
      await t.exec(sql);
      await t.run("INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)", f, new Date().toISOString());
    });
  }
}

export function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  // Hosting serverless tidak punya disk permanen: database lokal tidak boleh dipakai di sana.
  if (onServerlessHost()) {
    throw new Error("DATABASE_URL belum diisi: di Cloudflare database memakai binding D1 \"DB\", di hosting lain isi DATABASE_URL.");
  }
  return "file:" + path.join(process.cwd(), "data", "undangan.db").replace(/\\/g, "/");
}

/** Membuka koneksi dan menjalankan migration yang belum diterapkan. */
export async function openDb(url = databaseUrl(), authToken = process.env.DATABASE_AUTH_TOKEN): Promise<Database> {
  if (url.startsWith("file:")) fs.mkdirSync(path.dirname(path.resolve(url.slice(5))), { recursive: true });
  const db = new Database(createClient({ url, authToken }));
  if (url.startsWith("file:")) {
    await db.client!.execute("PRAGMA journal_mode = WAL").catch(() => {});
    await db.client!.execute("PRAGMA busy_timeout = 5000").catch(() => {});
  }
  await migrate(db);
  return db;
}

const g = globalThis as unknown as { __undanganDb?: Promise<Database> };

/** Di Cloudflare Workers memakai binding D1 "DB" (migration dijalankan lewat wrangler, bukan di sini). */
async function openFromEnv(): Promise<Database> {
  const d1 = (await cloudflareBindings())?.DB;
  if (d1) return new Database(d1);
  if (onWorkers()) throw new Error("Binding D1 \"DB\" belum ada: buat database D1 dan isi database_id di wrangler.jsonc.");
  return openDb();
}

export function getDb(): Promise<Database> {
  if (!g.__undanganDb) {
    g.__undanganDb = openFromEnv().catch((e) => {
      g.__undanganDb = undefined;
      throw e;
    });
  }
  return g.__undanganDb;
}

/** Dipakai oleh test untuk mengganti koneksi. */
export function setDb(db: Database) {
  g.__undanganDb = Promise.resolve(db);
}
