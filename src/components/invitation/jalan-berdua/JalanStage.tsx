"use client";

// Panggung Jalan Berdua: mobil pengantin menjauh di jalan (4 detik), lalu kalimat, nama yang digores pena, tanggal,
// jam, dan tempat muncul. Lewati / ketuk layar = langsung ke akhir. Semua posisi dari --u (1/1200 lebar lukisan).
// Di halaman tamu (/u/[token]) undangan baru diaktifkan setelah animasi selesai: jawaban aktivasi memasang cookie dan
// memuat ulang halaman, jadi kalau dikirim di awal animasinya terpotong. Halaman yang dimuat sama dengan frame akhir.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction } from "@/app/u/actions";
import { focusPosition } from "@/lib/focus";
import type { Locale } from "@/lib/format";

type Huruf = Record<string, [number, string, [string, number, number][][]]>;
type Gores = { p: SVGPathElement; L: number; w: number };
type Bentuk = { u: SVGElement; g: Gores[][]; m?: SVGMaskElement; id?: string };
const NS = "http://www.w3.org/2000/svg";
const LAJU = 4000;
let hurufMuat: Promise<Huruf> | null = null;
const ambilHuruf = () => (hurufMuat ??= fetch("/themes/jalan-berdua/huruf.json").then((r) => r.json() as Promise<Huruf>));
const el = <K extends keyof SVGElementTagNameMap>(n: K, o: Record<string, string | number> = {}, ...k: (Node | string)[]) => {
  const e = document.createElementNS(NS, n);
  for (const a in o) e.setAttribute(a, String(o[a]));
  e.append(...k);
  return e;
};

const ERR = { id: "Undangan belum bisa dibuka. Silakan coba lagi.", en: "The invitation could not be opened. Try again." };

/** fase awal: "kunci" = sampul (mobil belum berangkat), "selesai" = langsung tampilan akhir (halaman tamu yang sudah dibuka). */
export default function JalanStage({ names: [a, b], locale, token, start, panggung, children }: {
  names: [string, string]; locale: Locale; token?: string; start: "kunci" | "selesai"; panggung: ReactNode; children?: ReactNode;
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [fase, setFase] = useState<"kunci" | "jalanin" | "selesai">(start);
  const [error, setError] = useState(false);

  // Kunci gulir selama sampul/animasi tampil.
  useEffect(() => {
    if (fase === "selesai") return;
    const h = document.documentElement, bo = document.body.style.overflow, ho = h.style.overflow;
    document.body.style.overflow = "hidden"; h.style.overflow = "hidden";
    return () => { document.body.style.overflow = bo; h.style.overflow = ho; };
  }, [fase]);

  useEffect(() => {
    const R = root.current;
    if (!R) return;
    const q = <T extends Element = HTMLElement>(s: string) => R.querySelector<T>(s);
    const semua = <T extends Element = HTMLElement>(s: string, e: ParentNode = R) => [...e.querySelectorAll<T>(s)];
    const hemat = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let HURUF: Huruf | null = null, selesaiKah = start === "selesai", anim: Animation[] | null = null, jeda = 0, raf = 0, no = 0, mati = false;
    const kv = document.createElement("canvas").getContext("2d");
    const lebar = (t: string) => { if (!kv) return t.length * 400; kv.font = '1000px "Jalan Rouge"'; return kv.measureText(t).width; };

    /* nama yang ditulis dengan pena: pilih susunan baris dengan huruf terbesar yang masih muat di W x H */
    function susun(W: number, H: number) {
      const pecah = (t: string, n: number) => {
        const k = t.split(/\s+/).filter(Boolean);
        if (n >= k.length) return n === k.length ? k : null;
        let baik: string[] | null = null, m = 1e9;
        const coba = (i: number, sisa: number, pot: string[]) => {
          if (!sisa) { const r = [...pot, k.slice(i).join(" ")], w = Math.max(...r.map(lebar)); if (w < m) { m = w; baik = r; } return; }
          for (let j = i + 1; j <= k.length - sisa; j++) coba(j, sisa - 1, [...pot, k.slice(i, j).join(" ")]);
        };
        coba(0, n - 1, []);
        return baik as string[] | null;
      };
      const calon: string[][] = [[b ? `${a} & ${b}` : a]];
      if (b) for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) { const x = pecah(a, i), y = pecah(b, j); if (x && y) calon.push([...x, "& " + y[0], ...y.slice(1)]); }
      let pilih: { r: string[]; s: number } | null = null;
      for (const r of calon) {
        const s = Math.min(96, (W / Math.max(...r.map(lebar))) * 1000, H / (r.length * 0.86 + 0.32));
        if (!pilih || s > pilih.s * (r.length > pilih.r.length ? 1.14 : 1)) pilih = { r, s };
      }
      return pilih!;
    }
    type NamaSvg = SVGSVGElement & { _huruf?: Bentuk[][] };
    function gambarNama(svg: NamaSvg, tinggi: number) {
      const W = svg.getBoundingClientRect().width;
      if (W < 100 || !HURUF || !a) return 0;
      const { r, s } = susun(W, tinggi), lh = s * 0.86, H = lh * r.length + s * 0.32, k = s / 1000;
      svg.replaceChildren(); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.height = H + "px";
      svg._huruf = [];
      r.forEach((t, i) => {
        const x0 = (W - lebar(t) * k) / 2, y = lh * i + s * 0.82, B: Bentuk[] = [];
        [...t].forEach((c, j) => {
          const h = HURUF![c], x = x0 + (lebar(t.slice(0, j + 1)) - lebar(c)) * k;
          if (c === " ") return;
          if (!h) { const u = el("text", { x, y, "font-size": s, "font-family": "Jalan Rouge, cursive", fill: "currentColor" }, c); svg.append(u); B.push({ u, g: [] }); return; }
          const id = "jb-p" + ++no, m = el("mask", { id, maskUnits: "userSpaceOnUse", x: -600, y: -1100, width: h[0] + 1200, height: 1800 }), g: Gores[][] = [];
          h[2].forEach((z) => g.push(z.map(([d, L, w]) => { const p = el("path", { d, fill: "none", stroke: "#fff", "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round" }); m.append(p); return { p, L, w }; })));
          const p = el("path", { d: h[1], fill: "currentColor" }), u = el("g", { transform: `translate(${x} ${y}) scale(${k})` }, p);
          svg.append(u); B.push({ u: p, g, m, id });
        });
        svg._huruf!.push(B);
      });
      return s;
    }
    /* goreskan satu baris mulai saat t; hasil: waktu selesai */
    function gores(B: Bentuk[], t: number, A: Animation[]) {
      let akhir = t;
      const jarak = Math.min(95, 760 / B.length), cepat = B.length > 10 ? 0.17 : 0.3;
      B.forEach(({ u, g, m, id }, j) => {
        const mulai = t + j * jarak;
        if (!g.length) { A.push(u.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: mulai, fill: "both" })); return; }
        u.parentNode!.prepend(m!); u.setAttribute("mask", `url(#${id})`);
        A.push(u.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 30, delay: mulai, fill: "both" }));
        const fl = g.flat(), total = fl.reduce((n, x) => n + x.L, 0), lama = Math.min(1050, Math.max(220, total * cepat));
        let w = mulai;
        fl.forEach(({ p, L, w: tb }) => {
          const d = (lama * L) / total;
          p.style.strokeDasharray = `${L} ${L + tb * 2 + 20}`;
          A.push(p.animate([{ strokeDashoffset: L + tb }, { strokeDashoffset: L, offset: 0.002 }, { strokeDashoffset: 0 }], { duration: d, delay: w, fill: "both", easing: "linear" }));
          w += d;
        });
        akhir = Math.max(akhir, w);
      });
      return akhir;
    }
    /* tulisan kecil: huruf demi huruf */
    function ketik(e: HTMLElement, t: number, A: Animation[]) {
      const h = semua("i", e), d = Number(e.dataset.t);
      h.forEach((i, j) => A.push(i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: t + (d * j) / h.length, fill: "both", easing: "ease-out" })));
      return t + d + 120;
    }

    /* mobil: jarak bertambah, ukuran = 1/jarak, seperti benda yang sungguh menjauh di jalan */
    const mobil = q("#jb-mobil"), goyang = q("#jb-goyang"), cadar = q("#jb-cadar"), awal = q("#awal");
    if (!mobil || !goyang || !awal) return;
    type Pos = { x: number; y: number; z: number };
    const kini = () => {
      const s = parseFloat(getComputedStyle(awal.querySelector(".latar")!).width) / 1200, hz = mobil.offsetTop, H = awal.clientHeight;
      const y = Math.max(360, Math.min(556, (H - hz - 114) / s - 70)); // sisakan jalan untuk tulisan di bawah
      return { u: s, ke: { y, z: (0.47 * y) / 556, x: 4 } as Pos, dari: { y: Math.min(1050, (H - hz - 40) / s), z: 0.9, x: 0 } as Pos };
    };
    const letak = (o: Pos, u: number) => `translate(${(o.x * u).toFixed(2)}px,${(o.y * u).toFixed(2)}px) scale(${o.z.toFixed(4)})`;
    const taruh = (ujung: boolean) => { const { u, dari, ke } = kini(); mobil.style.transform = letak(ujung ? ke : dari, u); };
    const kibar = hemat || !cadar ? null : cadar.animate(Array.from({ length: 9 }, (_, i) => ({ transform: `translate3d(${-12.5 * Math.min(i, 7)}%,0,0)`, offset: i / 8, easing: "step-end" })), { duration: 1040, iterations: Infinity });
    const angin = (v: number) => { if (kibar) kibar.updatePlaybackRate ? kibar.updatePlaybackRate(v) : (kibar.playbackRate = v); };

    function tata() {
      taruh(selesaiKah);
      const L = q("#jb-langit"), n = L?.querySelector<NamaSvg>(".nama"), hz = mobil!.offsetTop;
      if (L && n) {
        const muat = () => { n.style.height = "0px"; return Math.max(84, Math.min(190, hz - (innerHeight < 700 ? 8 : 30) - L.offsetTop - L.offsetHeight)); };
        L.classList.remove("padat");
        const r = gambarNama(n, muat());
        if (r && r < 34) { L.classList.add("padat"); gambarNama(n, muat()); } // nama sangat panjang: kalimat ajakan mengalah
      }
      const tn = q<NamaSvg>("#tutup .nama");
      if (tn) gambarNama(tn, 210);
      semua<HTMLImageElement>("img[data-fx]").forEach((im) => {
        if (!im.naturalWidth) return;
        const lk = im.closest(".lukis");
        if (lk) { const w = im.naturalWidth > im.naturalHeight * 1.05; lk.classList.toggle("lebar", w); lk.classList.toggle("tegak", !w); }
        if (!im.clientWidth) return;
        const p = focusPosition(im.naturalWidth, im.naturalHeight, im.clientWidth, im.clientHeight, Number(im.dataset.fx), Number(im.dataset.fy));
        im.style.objectPosition = `${p.x}% ${p.y}%`;
      });
    }
    function cek() {
      raf = 0;
      if (!selesaiKah) return;
      const batas = innerHeight * 0.9;
      semua("[data-n]:not(.in)").forEach((e) => { if (e.getBoundingClientRect().top - 14 < batas) e.classList.add("in"); });
      const t = q("#tutup"), l = awal!.getBoundingClientRect().bottom > 0 || (t ? t.getBoundingClientRect().top < innerHeight : false);
      if (kibar) { if (l) { if (kibar.playState === "paused") kibar.play(); } else kibar.pause(); }
    }

    async function selesai() {
      if (!anim) return;
      const A = anim;
      anim = null; clearTimeout(jeda); angin(0.62);
      selesaiKah = true;
      taruh(true);
      setFase("selesai");
      const sp = q("#jb-sampul"); if (sp) sp.hidden = true;
      A.forEach((x) => { x.onfinish = null; x.cancel(); });
      semua("[mask]").forEach((e) => e.removeAttribute("mask"));
      semua("mask").forEach((m) => m.remove());
      cek();
      if (token) {
        const ok = await activateInvitationAction(token).then((r) => !!r?.ok, () => false);
        if (mati) return;
        if (ok) { router.refresh(); return; }
        setError(true);
        ulangi();
      }
    }
    async function berangkat() {
      if (anim || selesaiKah) return;
      setError(false);
      if (hemat) { anim = []; setFase("jalanin"); void selesai(); return; }
      if (!HURUF) { await siap; if (anim || mati) return; }
      const A: Animation[] = (anim = []), { u, dari, ke: KE } = kini();
      setFase("jalanin"); angin(1.35);
      const sp = q("#jb-sampul");
      if (sp) A.push(sp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: "both", easing: "ease" }));
      const K = 40, d0 = 1 / dari.z, d1 = 1 / KE.z, kf: Keyframe[] = [];
      const v = (x: number) => (x < 0.16 ? (x * x) / 0.32 : x < 0.5 ? 0.08 + (x - 0.16) : 0.08 + 0.34 + (x - 0.5) - (x - 0.5) * (x - 0.5));
      for (let i = 0; i <= K; i++) {
        const t = i / K, qq = v(t) / v(1), d = d0 + (d1 - d0) * qq, z = 1 / d, w = (z - KE.z) / (dari.z - KE.z);
        kf.push({ transform: letak({ y: KE.y + (dari.y - KE.y) * w, z, x: KE.x * (1 - w) + Math.sin(qq * Math.PI) * 7 }, u), offset: t });
      }
      A.push(mobil!.animate(kf, { duration: LAJU, delay: 120, fill: "both" }));
      const G: Keyframe[] = [];
      for (let i = 0; i <= 44; i++) { const t = i / 44, am = (i < 2 ? i / 2 : 1) * Math.pow(1 - t, 0.7) * 4.2 * u; G.push({ transform: i === 44 ? "none" : `translateY(${(Math.sin(i * 2.1) * am).toFixed(2)}px) rotate(${(Math.sin(i * 1.3) * 0.28 * (1 - t)).toFixed(3)}deg)` }); }
      A.push(goyang!.animate(G, { duration: LAJU, delay: 120, fill: "both" }));
      // tulisan mengikuti saat mobil hampir sampai
      let t = 3300;
      const N = q<NamaSvg>("#jb-langit .nama"), T = semua(".tulis", awal!);
      if (T[0]) t = ketik(T[0], t, A) + 60;
      for (const B of N?._huruf ?? []) t = gores(B, t, A) + 60;
      const tr = q("#jb-terang");
      if (tr) A.push(tr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: t + 1500, fill: "both" }));
      for (const e of T.slice(1)) {
        if (e.matches("a")) A.push(e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: t, fill: "both" }));
        t = ketik(e, t, A) + (e.matches(".tgl,.ajak") ? 0 : 90);
      }
      jeda = window.setTimeout(() => angin(0.62), LAJU);
      const X = mobil!.animate([], { duration: t + 200 });
      A.push(X);
      X.onfinish = () => void selesai();
    }
    function ulangi() {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      selesaiKah = false;
      setFase("kunci");
      const sp = q("#jb-sampul"); if (sp) sp.hidden = false;
      angin(1);
      tata();
      if (!hemat) awal!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease" });
    }

    const buka = q("#jb-buka"), lewati = q("#jb-lewati"), ulang = q("#jb-ulang");
    const onBuka = (e: Event) => { e.stopPropagation(); void berangkat(); };
    const onLewati = (e: Event) => { e.stopPropagation(); void selesai(); };
    const onAwal = () => { if (anim) void selesai(); };
    const onUlang = () => ulangi();
    buka?.addEventListener("click", onBuka); lewati?.addEventListener("click", onLewati); awal.addEventListener("click", onAwal); ulang?.addEventListener("click", onUlang);

    const fotoMuat = () => tata();
    semua<HTMLImageElement>("img[data-fx]").forEach((im) => { if (!im.complete) im.addEventListener("load", fotoMuat, { once: true }); });
    tata();
    const siap = Promise.all([
      ambilHuruf(),
      document.fonts?.load('40px "Jalan Rouge"', "Aa&"), document.fonts?.load('20px "Jalan Oranienbaum"', "Aa"), document.fonts?.load('20px "Jalan Goudy"', "Aa"),
    ]).then(([h]) => { if (mati) return; HURUF = h; tata(); }, () => {});
    let lw = innerWidth, lh = innerHeight;
    const onResize = () => {
      if (innerWidth === lw && Math.abs(innerHeight - lh) < 130 && (anim || selesaiKah)) return; // bilah alamat muncul/hilang: jangan potong animasi
      lw = innerWidth; lh = innerHeight;
      if (anim) void selesai();
      tata(); cek();
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(cek); };
    addEventListener("resize", onResize);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("load", onResize);
    cek();
    return () => {
      mati = true;
      buka?.removeEventListener("click", onBuka); lewati?.removeEventListener("click", onLewati); awal.removeEventListener("click", onAwal); ulang?.removeEventListener("click", onUlang);
      removeEventListener("resize", onResize); removeEventListener("scroll", onScroll); removeEventListener("load", onResize);
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(jeda); kibar?.cancel(); anim?.forEach((x) => x.cancel());
    };
    // Sengaja hanya saat nama/mode berubah: tata letak lain diatur lewat event.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, token, start]);

  return (
    <div ref={root} className={`theme-jalan ${fase}`} lang={locale}>
      <main>
        {panggung}
        {error && <p role="alert" className="err" style={{ position: "fixed", zIndex: 30, left: 0, right: 0, bottom: 24, textAlign: "center", color: "var(--marun)" }}>{ERR[locale]}</p>}
        {children && <div id="jb-isi" inert={fase !== "selesai"}>{children}</div>}
      </main>
    </div>
  );
}
