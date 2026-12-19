// Koneksi database libSQL: file SQLite lokal (development) atau Turso (online). SQL-nya sama persis.
//   Lokal : DATABASE_URL=file:data/undangan.db
//   Turso : DATABASE_URL=libsql://nama-db.turso.io  + DATABASE_AUTH_TOKEN=...
import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from "@libsql/client";
import fs from "fs";
import { onServerlessHost, onWorkers } from "./runtime";
import path from "path";

type Arg = string | number | null | boolean | bigint | Uint8Array | undefined;
type Exec = Client | Transaction;

function rows<T>(rs: ResultSet): T[] {
  return rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])) as T);
}
const isBusy = (e: unknown) => e instanceof Error && /SQLITE_BUSY|database is locked/i.test(`${(e as { code?: string }).code ?? ""} ${e.message}`);
const clean = (args: Arg[]) => args.map((a) => (a === undefined ? null : a)) as InArgs;

/** Antarmuka kecil yang dipakai seluruh aplikasi (dan bisa dipakai di dalam transaksi). */
export class Db {
  constructor(protected ex: Exec) {}
  async all<T>(sql: string, ...args: Arg[]): Promise<T[]> {
    return rows<T>(await this.ex.execute({ sql, args: clean(args) }));
  }
  async get<T>(sql: string, ...args: Arg[]): Promise<T | undefined> {
    return (await this.all<T>(sql, ...args))[0];
  }
  async run(sql: string, ...args: Arg[]): Promise<{ changes: number }> {
    const rs = await this.ex.execute({ sql, args: clean(args) });
    return { changes: rs.rowsAffected };
  }
  async exec(sql: string) {
    await this.ex.executeMultiple(sql);
  }
}

/** Koneksi utama. tx() menjalankan fungsi dalam satu transaksi tulis (BEGIN IMMEDIATE): semua atau tidak sama sekali. */
export class Database extends Db {
  constructor(public client: Client) {
    super(client);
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
    const t = await this.client.transaction("write");
    try {
      const out = await fn(new Db(t));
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
    this.client.close();
  }
}

export async function migrate(db: Database) {
  await db.run(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)`);
  const dir = path.join(process.cwd(), "db", "migrations");
  // Di Cloudflare folder migration tidak ikut terbawa; migration dijalankan saat build (npm run cf:build).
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
    throw new Error("DATABASE_URL belum diisi di pengaturan hosting (Cloudflare → Worker → Settings → Variables and Secrets).");
  }
  return "file:" + path.join(process.cwd(), "data", "undangan.db").replace(/\\/g, "/");
}

/** Membuka koneksi dan menjalankan migration yang belum diterapkan. */
export async function openDb(url = databaseUrl(), authToken = process.env.DATABASE_AUTH_TOKEN): Promise<Database> {
  if (url.startsWith("file:")) fs.mkdirSync(path.dirname(path.resolve(url.slice(5))), { recursive: true });
  const db = new Database(createClient({ url, authToken }));
  if (url.startsWith("file:")) {
    await db.client.execute("PRAGMA journal_mode = WAL").catch(() => {});
    await db.client.execute("PRAGMA busy_timeout = 5000").catch(() => {});
  }
  await migrate(db);
  return db;
}

const g = globalThis as unknown as { __undanganDb?: Promise<Database> };

export function getDb(): Promise<Database> {
  if (!g.__undanganDb) {
    g.__undanganDb = openDb().catch((e) => {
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
