// Merekam intro setiap desain menjadi klip 5 detik untuk kartu katalog: public/themes/<slug>/intro.mp4
// Khusus Mac (Chrome + Swift). Jalankan situs dulu, lalu: node scripts/rekam-intro.mjs http://localhost:3000 [slug ...]
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const [base = "http://localhost:3000", ...only] = process.argv.slice(2);
// Lama perekaman setelah tombol ditekan (detik); bila lebih panjang dari klip, dipercepat.
const DESIGNS = { klasik: 5, burgundy: 7, "tirai-beludru": 6, "taman-pegunungan": 6.5, minangkabau: 4.6, "sakura-fuji": 4.4, "taman-kertas": 5.6, "malam-lentera": 6, "gapura-bali": 5.8, "wayang-kulit": 5.7, "panggung-cat-air": 5 };
const FPS = 24, SECONDS = 5, HOLD = 0.5, FADE = 8, W = 480, H = 600;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "intro-"));

const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${tmp}/profil`, "--use-angle=metal", "--hide-scrollbars", "--mute-audio", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const port = await new Promise((resolve, reject) => {
  let log = "";
  chrome.stderr.on("data", (d) => { log += d; const m = log.match(/127\.0\.0\.1:(\d+)/); if (m) resolve(m[1]); });
  chrome.on("exit", () => reject(new Error("Chrome gagal dibuka:\n" + log)));
});
try {
  const [page] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0, frames = [];
  const pending = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { pending.get(m.id)?.(m.result ?? m.error); pending.delete(m.id); }
    if (m.method === "Page.screencastFrame") {
      frames.push({ t: m.params.metadata.timestamp, jpg: Buffer.from(m.params.data, "base64") });
      void send("Page.screencastFrameAck", { sessionId: m.params.sessionId });
    }
  };
  const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 400, height: 500, deviceScaleFactor: 1.5, mobile: true });

  for (const [slug, length] of Object.entries(DESIGNS)) {
    if (only.length && !only.includes(slug)) continue;
    await send("Page.navigate", { url: `${base}/desain/${slug}/pratinjau?embed=1` });
    await wait(5000);
    await run(`document.head.insertAdjacentHTML("beforeend", "<style>.bd-skip,.mountain-control,.velvet-dance-toggle,button[aria-pressed]{display:none!important}</style>")`);
    frames = [];
    await send("Page.startScreencast", { format: "jpeg", quality: 92 });
    await wait(HOLD * 1000);
    const how = await run(`(() => {
      const b = ${slug !== "klasik"} && (document.querySelector(".bd-open-btn") ?? document.querySelector("form button[type=submit]"));
      if (b) { b.click(); return "intro"; } // Klasik tidak punya intro: halamannya digulir pelan.
      const t0 = performance.now(), end = innerHeight * 1.5;
      const step = (now) => { const p = Math.min(1, (now - t0) / ${length * 1000 - 400}); scrollTo(0, end * p * p * (3 - 2 * p)); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); return "gulir";
    })()`);
    await wait(length * 1000 + 200);
    await send("Page.stopScreencast");

    const dir = path.join(tmp, slug);
    fs.mkdirSync(dir);
    const start = frames[0].t, span = HOLD + length, total = FPS * SECONDS;
    const at = (t) => frames.findLast((f) => f.t - start <= t) ?? frames[0];
    const resize = (jpg) => sharp(jpg).resize(W, H, { fit: "cover", position: "top" });
    const first = await resize(frames[0].jpg).removeAlpha().toBuffer();
    for (let i = 0; i < total; i++) {
      let image = resize(at((i / (total - 1)) * span).jpg);
      const k = i - (total - FADE); // Beberapa bingkai terakhir melebur ke awal supaya pengulangan halus.
      if (k >= 0) {
        const veil = await sharp(first).ensureAlpha((k + 1) / (FADE + 1)).png().toBuffer();
        image = sharp(await image.toBuffer()).composite([{ input: veil }]);
      }
      await image.jpeg({ quality: 95 }).toFile(path.join(dir, `${String(i).padStart(4, "0")}.jpg`));
    }
    const out = `public/themes/${slug}`;
    fs.mkdirSync(out, { recursive: true });
    execFileSync("swift", ["scripts/rekam-intro.swift", dir, `${dir}/intro.mp4`, String(FPS)], { stdio: ["ignore", "ignore", "inherit"] });
    fs.copyFileSync(`${dir}/intro.mp4`, `${out}/intro.mp4`); // ditulis di folder sementara dulu: perekam video meninggalkan berkas sisa
    console.log(slug, how, `${frames.length} bingkai`, `${Math.round(fs.statSync(`${out}/intro.mp4`).size / 1024)} KB`);
    if (process.env.KEEP) fs.cpSync(dir, path.join(process.env.KEEP, slug), { recursive: true });
  }
  ws.close();
} finally {
  chrome.removeAllListeners("exit");
  chrome.kill();
  await wait(800);
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
