// Klien SMTP kecil untuk Cloudflare Workers (nodemailer butuh modul jaringan Node yang tidak ada di sana).
// Memakai socket TCP Workers: port 465 langsung TLS, port lain lewat STARTTLS. Port 25 diblokir Cloudflare.
export type SmtpMail = { host: string; port: number; user: string; pass: string; fromName: string; to: string; subject: string; html: string; text: string };

type Socket = { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array>; startTls(): Socket; close(): Promise<void> };
type Connect = (address: { hostname: string; port: number }, options: { secureTransport: "on" | "starttls" }) => Socket;

const enc = new TextEncoder();
const b64 = (s: string) => btoa(String.fromCharCode(...enc.encode(s)));
const encodedWord = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);
const wrap = (s: string) => s.replace(/.{1,76}/g, "$&\r\n");

/** Pesan MIME multipart (teks + HTML), header dan isi aman untuk karakter non-ASCII. */
export function buildMessage(m: Pick<SmtpMail, "user" | "fromName" | "to" | "subject" | "html" | "text">, now = new Date(), id = crypto.randomUUID()) {
  const boundary = `b_${id.replace(/-/g, "")}`;
  const domain = m.user.split("@")[1] ?? "localhost";
  const name = encodedWord(m.fromName.replace(/["\r\n]/g, ""));
  const body = [
    `From: ${name.startsWith("=?") ? name : `"${name}"`} <${m.user}>`,
    `To: <${m.to}>`,
    `Subject: ${encodedWord(m.subject.replace(/[\r\n]/g, " "))}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${id}@${domain}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(b64(m.text)),
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(b64(m.html)),
    `--${boundary}--`,
    "",
  ].join("\r\n");
  return { body, id: `<${id}@${domain}>` };
}

class Conversation {
  private buffer = "";
  private reader: ReadableStreamDefaultReader<Uint8Array>;
  private writer: WritableStreamDefaultWriter<Uint8Array>;
  private decoder = new TextDecoder();
  constructor(public socket: Socket) {
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
  }
  /** Membaca satu balasan (bisa beberapa baris "250-...") dan memastikan kodenya sesuai. */
  async expect(...codes: number[]) {
    for (;;) {
      const lines = this.buffer.split("\r\n");
      const done = lines.findIndex((l) => /^\d{3} /.test(l));
      if (done >= 0) {
        const reply = lines.slice(0, done + 1).join("\n");
        this.buffer = lines.slice(done + 1).join("\r\n");
        const code = Number(reply.split("\n").at(-1)!.slice(0, 3));
        if (!codes.includes(code)) throw new Error(reply.slice(0, 200));
        return reply;
      }
      const { value, done: closed } = await this.reader.read();
      if (closed) throw new Error("Server SMTP menutup koneksi.");
      this.buffer += this.decoder.decode(value, { stream: true });
    }
  }
  async send(line: string, ...codes: number[]) {
    await this.writer.write(enc.encode(`${line}\r\n`));
    return this.expect(...codes);
  }
  release() {
    this.reader.releaseLock();
    this.writer.releaseLock();
  }
}

export async function sendViaSocket(m: SmtpMail): Promise<string> {
  // webpackIgnore: modul bawaan Workers, tidak ada di Node.js.
  const { connect } = (await import(/* webpackIgnore: true */ "cloudflare:sockets" as string)) as { connect: Connect };
  const implicit = m.port === 465;
  let c = new Conversation(connect({ hostname: m.host, port: m.port }, { secureTransport: implicit ? "on" : "starttls" }));
  try {
    await c.expect(220);
    await c.send("EHLO weddinginv", 250);
    if (!implicit) {
      await c.send("STARTTLS", 220);
      c.release();
      c = new Conversation(c.socket.startTls());
      await c.send("EHLO weddinginv", 250);
    }
    await c.send("AUTH LOGIN", 334);
    await c.send(b64(m.user), 334);
    await c.send(b64(m.pass), 235);
    await c.send(`MAIL FROM:<${m.user}>`, 250);
    await c.send(`RCPT TO:<${m.to}>`, 250, 251);
    await c.send("DATA", 354);
    const { body, id } = buildMessage(m);
    // Baris yang diawali titik digandakan (aturan SMTP), lalu pesan ditutup dengan "." sendiri.
    await c.send(`${body.replace(/\r\n\./g, "\r\n..")}\r\n.`, 250);
    await c.send("QUIT", 221).catch(() => {});
    return id;
  } finally {
    await c.socket.close().catch(() => {});
  }
}
