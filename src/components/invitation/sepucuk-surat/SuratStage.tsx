"use client";

// Panggung amplop Sepucuk Surat dan tata letak halamannya.
// - Nama melengkung (svg.busur) dihitung di sini karena butuh ukuran huruf sebenarnya.
// - Amplop: segel diketuk, tutup terbuka, kartu (salinan bagian #kartu) naik lalu membesar tepat menjadi halaman.
//   Hanya transform/opacity (Web Animations API), total 2,9 detik. "Lewati" atau ketuk saat berjalan = lompat ke akhir.
// - Di halaman tamu (/u/[token]) undangan diaktifkan begitu animasi selesai; lalu halaman dimuat ulang
//   dan isinya sama persis dengan frame terakhir, jadi pergantiannya tidak terlihat.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { activateInvitationAction } from "@/app/u/actions";
import { focusPosition } from "@/lib/focus";
import type { Locale } from "@/lib/format";
import { HIASAN } from "./hiasan";
import Burung from "./Burung";
import { kata, suratInitials, type Kata, type SuratWarna } from "./warna";

const WORDS = {
  id: { dear: "Kepada Yth.", tap: "Ketuk segel untuk membuka", open: "Buka undangan", skip: "Lewati", replay: "Putar ulang amplop", error: "Undangan belum bisa dibuka. Silakan coba lagi." },
  en: { dear: "Dear", tap: "Tap the seal to open", open: "Open invitation", skip: "Skip", replay: "Replay the envelope", error: "The invitation could not be opened. Try again." },
} as const;

const T = 3300, JARAK = 0.085, NS = "http://www.w3.org/2000/svg";
let ctx: CanvasRenderingContext2D | null = null;
const kv = () => (ctx ??= document.createElement("canvas").getContext("2d"));
function lebar(ks: Kata[]) {
  const c = kv();
  let w = 0;
  ks.forEach((k, i) => {
    const sp = i < ks.length - 1 ? " " : "";
    if (c) c.font = `${100 * k.s}px "Surat Della",serif`;
    w += (c ? c.measureText(k.t + sp).width : (k.t.length + sp.length) * 60 * k.s) + (k.t.length + sp.length) * JARAK * 100 * k.s;
  });
  return w / 100;
}
const DAN: Kata = { t: "&", s: 1 };
function belah(ks: Kata[]) {
  let baik: Kata[][] = [ks, []], m = 1e9;
  for (let i = 1; i < ks.length; i++) {
    if ((ks[i - 1].s < 1 && !/,$/.test(ks[i - 1].t)) || (ks[i - 1].s < 1 && ks[i].s < 1)) continue;
    const w = Math.max(lebar(ks.slice(0, i)), lebar(ks.slice(i)));
    if (w < m) { m = w; baik = [ks.slice(0, i), ks.slice(i)]; }
  }
  return baik.filter((x) => x.length);
}
/** Nama pendek: satu lengkung. Huruf di bawah 27px: dua lengkung. Di bawah 20px: empat lengkung sepusat. */
function susun(W: number, a: string, b: string, R: number, loc: string) {
  const A = kata(a, loc), B = b ? kata(b, loc) : null;
  const sudut = (r: number) => Math.min(1.0, Math.asin(Math.min(1, (W / 2 - 22) / r)));
  const ukur = (rows: Kata[][], maks: number) => {
    let s = maks;
    for (let n = 0; n < 3; n++) rows.forEach((k, i) => { const r = R + (rows.length - 1 - i) * s * 1.24; s = Math.min(s, (2 * r * sudut(r + s * 0.7)) / Math.max(0.01, lebar(k))); });
    return s;
  };
  let rows = [B ? [...A, DAN, ...B] : A], s = ukur(rows, B ? 42 : 27);
  if (B && s < 27) { rows = [A, [DAN, ...B]]; s = ukur(rows, 34); }
  if (B && s < 20) { const x = belah(A), y = belah(B); rows = [...x, [DAN, ...y[0]], ...y.slice(1)]; s = ukur(rows, 23); }
  return { rows, s };
}
let no = 0;
function busur(svg: SVGSVGElement, a: string, b: string, rasio: number, loc: string) {
  const W = svg.getBoundingClientRect().width || (svg.parentNode as HTMLElement).clientWidth;
  if (W < 120 || !a) return null;
  const R = Math.max(150, W * rasio), { rows, s } = susun(W, a, b, R, loc), lh = s * 1.24, H = Math.ceil(s * 0.8 + (rows.length - 1) * lh);
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.height = H + "px";
  svg.setAttribute("aria-label", b ? `${a} & ${b}` : a);
  rows.forEach((ks, i) => {
    const r = R + (rows.length - 1 - i) * lh, cy = H + R, id = "ss-busur" + ++no;
    const p = document.createElementNS(NS, "path"), t = document.createElementNS(NS, "text"), q = document.createElementNS(NS, "textPath");
    p.setAttribute("id", id); p.setAttribute("fill", "none"); p.setAttribute("d", `M${W / 2 - r} ${cy}A${r} ${r} 0 0 1 ${W / 2 + r} ${cy}`);
    q.setAttribute("href", "#" + id); q.setAttribute("startOffset", "50%"); t.setAttribute("text-anchor", "middle");
    ks.forEach((k, j) => {
      const u = document.createElementNS(NS, "tspan");
      u.setAttribute("font-size", (s * k.s).toFixed(2)); u.setAttribute("letter-spacing", (s * k.s * JARAK).toFixed(2));
      u.textContent = k.t + (j < ks.length - 1 ? " " : "");
      q.append(u);
    });
    t.append(q); svg.append(p, t);
  });
  const x = Math.min(W / 2 - 22, R * 0.84);
  return { H, turun: R - Math.sqrt(Math.max(0, R * R - x * x)) };
}

/* ---------- burung ----------
   Yang bergerak hanya transform dan opacity. pola = jumlah kepak, negatif = melayang sekian milidetik (1 kepak 330 ms). */
const HADAP = [22, 48]; // arah hadap burung di gambar, derajat di atas garis datar
function kepak(g: HTMLElement, baris: number, pola: number[], mulai: number, lama: number) {
  const kf: [number, number][] = [];
  let t = 0, k = 0;
  const x = (n: number) => `translate3d(${-120 * n}px,${-104 * baris}px,0)`;
  while (t < lama) {
    const p = pola[k++ % pola.length];
    if (p < 0) { kf.push([t, 12]); t -= p; } else for (let j = 0; j < p * 12 && t < lama; j++) { kf.push([t, j % 12]); t += 27.5; }
  }
  const f: Keyframe[] = kf.filter((e) => e[0] < lama).map(([w, n]) => ({ transform: x(n), offset: w / lama, easing: "step-end" }));
  f.push({ ...f[f.length - 1], offset: 1 });
  return g.animate(f, { duration: lama, delay: mulai, fill: "both" });
}
type Pt = [number, number];
type Jalur = { jalur: [Pt, Pt, Pt, Pt]; besar: [number, number]; baris: number; pola: number[]; mulai: number; lama: number; muncul?: number; mudah?: number };
/** Terbang di sepanjang lengkung 4 titik, condong mengikuti arah naik/turun. */
function terbang(b: HTMLElement, { jalur: [a, p, q, z], besar, baris, pola, mulai, lama, muncul = 0.1, mudah = 1 }: Jalur) {
  const kiri = z[0] < a[0], kf: Keyframe[] = [], L = 28;
  b.classList.toggle("kiri", kiri);
  for (let i = 0; i <= L; i++) {
    const w = i / L, t = Math.pow(w, mudah), u = 1 - t;
    const x = (n: number) => u * u * u * a[n] + 3 * u * u * t * p[n] + 3 * u * t * t * q[n] + t * t * t * z[n];
    const d = (n: number) => 3 * u * u * (p[n] - a[n]) + 6 * u * t * (q[n] - p[n]) + 3 * t * t * (z[n] - q[n]);
    const naik = Math.atan2(-d(1), Math.abs(d(0))) * 57.3, putar = Math.max(-38, Math.min(38, (HADAP[baris] - naik) * 0.8)) * (kiri ? -1 : 1);
    kf.push({ transform: `translate3d(${x(0).toFixed(1)}px,${x(1).toFixed(1)}px,0) rotate(${putar.toFixed(1)}deg) scale(${(besar[0] + (besar[1] - besar[0]) * Math.sqrt(t)).toFixed(3)})`, offset: w });
  }
  const g = b.querySelector("img")!;
  return [
    b.animate(kf, { duration: lama, delay: mulai, fill: "both" }),
    b.animate([{ opacity: 0 }, { opacity: 1, offset: muncul }, { opacity: 1 }], { duration: lama, delay: mulai, fill: "both" }),
    kepak(g, baris, pola, mulai, lama),
  ];
}

type Props = {
  warna: SuratWarna; locale: Locale; names: [string, string]; salutation: string;
  /** stage: tampilkan amplop dulu. cover: halaman tamu yang belum dibuka (perlu token). */
  stage: boolean; token?: string; replay: boolean; children: ReactNode;
};

export default function SuratStage({ warna, locale, names: [a, b], salutation, stage, token, replay, children }: Props) {
  const w = WORDS[locale];
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const jalan = useRef<Animation[] | null>(null);
  const awal = useRef({ H: 0, s: 1, turun: 0, y0: 0, y1: 0 });
  const aktif = useRef<Promise<boolean> | null>(null);
  const lewat = useRef<Animation[] | null>(null);
  const [open, setOpen] = useState(!stage);
  const [error, setError] = useState(false);
  const $ = useCallback((sel: string) => root.current?.querySelector<HTMLElement>(sel) ?? null, []);
  const img = (f: string) => `/themes/sepucuk-surat/${warna}/${f}.webp`;

  const siapkan = useCallback(() => {
    const kartu = $("#ss-kartu"), kedok = $("#ss-kedok"), set = $("#ss-set"), g1 = $("#ss-g1");
    if (!kartu || !kedok || !set || !g1) return;
    const k = kartu.cloneNode(true) as HTMLElement;
    k.id = "ss-kartu2"; k.setAttribute("aria-hidden", "true"); k.removeAttribute("data-n");
    k.querySelectorAll("[id]").forEach((n) => { n.id = n.id.replace(/^ss-busur/, "ss-ganda"); });
    k.querySelectorAll("textPath").forEach((n) => n.setAttribute("href", (n.getAttribute("href") ?? "").replace("#ss-busur", "#ss-ganda")));
    kedok.replaceChildren(k);
    const H = set.clientHeight, W = set.clientWidth, ew = g1.offsetWidth, et = g1.offsetTop, eh = (ew * 232) / 342;
    const s = (0.87 * ew) / W, turun = H - (et + eh) + eh * 0.1;
    awal.current = { H, s, turun, y0: et + eh * 0.05, y1: Math.max(14, (H - H * s) * 0.3) };
    k.style.transform = `translateY(${awal.current.y0}px) scale(${s})`;
  }, [$]);

  const tata = useCallback(() => {
    const el = root.current;
    if (!el) return;
    el.querySelectorAll<SVGSVGElement>("main svg.busur").forEach((svg) => {
      const nama = svg.dataset.b === "nama";
      const h = nama ? busur(svg, a, b, 0.51, locale) : busur(svg, svg.dataset.label ?? "", "", 0.62, locale);
      if (!h || !nama) return;
      if (svg.closest("#ss-kartu")) $("#ss-kartu")?.style.setProperty("--bh", h.H + "px");
      else $("#tutup")?.style.setProperty("--turun", h.turun + "px");
    });
    el.querySelectorAll<HTMLImageElement>("main img[data-fx]").forEach((im) => {
      if (!im.naturalWidth || !im.clientWidth) return;
      const ob = im.closest(".ob");
      if (ob) { ob.classList.toggle("lebar", im.naturalWidth > im.naturalHeight * 1.05); ob.classList.toggle("tegak", im.naturalWidth <= im.naturalHeight * 1.05); }
      const p = focusPosition(im.naturalWidth, im.naturalHeight, im.clientWidth, im.clientHeight, Number(im.dataset.fx), Number(im.dataset.fy));
      im.style.objectPosition = `${p.x}% ${p.y}%`;
    });
    // ukuran inisial di segel menyesuaikan panjangnya
    const ini = $("#ss-inisial"), c = kv();
    if (ini && c) { c.font = '100px "Surat Della",serif'; ini.style.setProperty("--ih", Math.min(0.09, 14.2 / Math.max(1, c.measureText(ini.textContent ?? "").width)).toFixed(4)); }
    if (stage && !jalan.current && $("#panggung")) siapkan();
  }, [a, b, locale, stage, $, siapkan]);

  // Sepasang burung melintas sekali di celah di atas nama pada bagian penutup.
  const pasanganLewat = useCallback(() => {
    const s = $("#tutup"), n = s?.querySelector(".busur"), box = $("#ss-pasangan");
    if (lewat.current || !s || !n || !box) return;
    const k = n.getBoundingClientRect();
    if (k.top > innerHeight * 0.72 || k.bottom < 0) return;
    const W = s.clientWidth, y = k.top - s.getBoundingClientRect().top, b = [...box.children] as HTMLElement[];
    if (b.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      ([[W / 2 - 36, y - 52, 0.72], [W / 2 + 38, y - 38, 0.58]] as const).forEach(([x, t, z], i) => {
        b[i].style.cssText = `opacity:1;transform:translate(${x}px,${t}px) scale(${z})`;
        b[i].querySelector("img")!.style.transform = "translate(-1440px,0)";
      });
      lewat.current = [];
      return;
    }
    lewat.current = [
      terbang(b[0], { jalur: [[-70, y + 40], [W * 0.16, y - 34], [W * 0.52, y - 66], [W + 80, y - 96]], besar: [0.84, 0.94], baris: 0, pola: [3, -520, 2, -420], mulai: 250, lama: 3600, muncul: 0.02 }),
      terbang(b[1], { jalur: [[-70, y + 44], [W * 0.12, y - 28], [W * 0.5, y - 56], [W + 80, y - 58]], besar: [0.66, 0.72], baris: 0, pola: [2, -460, 3, -380], mulai: 650, lama: 3800, muncul: 0.02 }),
    ].flat();
  }, [$]);

  const cek = useCallback(() => {
    const el = root.current;
    if (!el || el.querySelector("main[inert]")) return;
    const batas = innerHeight * 0.9;
    el.querySelectorAll<HTMLElement>("[data-n]:not(.in),[data-m]:not(.in)").forEach((e) => {
      if (e.getBoundingClientRect().top - (e.dataset.n != null ? 16 : 0) < batas) e.classList.add("in");
    });
    pasanganLewat();
  }, [pasanganLewat]);

  // Lima burung keluar dari amplop saat tutupnya terbuka, di belakang kartu (tidak menutupi nama atau foto).
  const lepasBurung = useCallback(() => {
    const e = $("#ss-g1"), set = $("#ss-set"), pg = $("#panggung"), box = $("#ss-kawanan");
    if (!e || !set || !pg || !box) return [];
    const H = awal.current.H, C = set.clientWidth / 2, ew = e.offsetWidth, y = e.offsetTop + ew * 0.1, P = pg.clientWidth / 2 + 90;
    const b = [...box.children] as HTMLElement[];
    const jalur: Jalur[] = [
      { jalur: [[C + ew * 0.12, y], [C + ew * 0.2, y - H * 0.16], [C + ew * 0.3, y - H * 0.26], [C + P, H * 0.07]], besar: [0.6, 1.15], baris: 0, pola: [4, -260, 2], mulai: 600, lama: 1750 },
      { jalur: [[C - ew * 0.16, y], [C - ew * 0.24, y - H * 0.13], [C - ew * 0.32, y - H * 0.22], [C - P, H * 0.13]], besar: [0.58, 1.0], baris: 0, pola: [3, -300, 3], mulai: 680, lama: 1700 },
      { jalur: [[C + ew * 0.02, y], [C - ew * 0.02, y - H * 0.18], [C + ew * 0.12, y - H * 0.36], [C + ew * 0.34, -90]], besar: [0.56, 0.8], baris: 1, pola: [5, -200, 2], mulai: 760, lama: 1450 },
      { jalur: [[C - ew * 0.07, y], [C - ew * 0.1, y - H * 0.16], [C - ew * 0.1, y - H * 0.32], [C - ew * 0.38, -90]], besar: [0.5, 0.68], baris: 1, pola: [4, -260, 2], mulai: 900, lama: 1450 },
      { jalur: [[C + ew * 0.26, y], [C + ew * 0.36, y - H * 0.07], [C + ew * 0.46, y - H * 0.12], [C + P, H * 0.26]], besar: [0.54, 0.9], baris: 0, pola: [3, -220, 3], mulai: 980, lama: 1500 },
    ];
    return jalur.flatMap((o, i) => (b[i] ? terbang(b[i], { ...o, mudah: 1.1 }) : []));
  }, [$]);

  // Selesai: di pratinjau amplop disembunyikan; di halaman tamu tunggu aktivasi, lalu muat ulang (frame terakhir tetap).
  const selesai = useCallback(async () => {
    const x = jalan.current;
    if (!x) return;
    if (token) {
      // Aktivasi baru dikirim setelah animasi: jawabannya memasang cookie tamu dan langsung memuat ulang halaman,
      // jadi kalau dikirim di awal, animasinya terpotong. Selama menunggu, frame terakhir (= halaman) tetap tampil.
      aktif.current ??= activateInvitationAction(token).then((r) => !!r?.ok, () => false);
      const ok = await aktif.current;
      if (ok) { router.refresh(); return; }
      setError(true);
      aktif.current = null;
      jalan.current = null;
      x.forEach((n) => n.cancel());
      const p = $("#panggung");
      p?.classList.remove("main"); p?.classList.add("napas");
      siapkan();
      return;
    }
    jalan.current = null;
    setOpen(true);
    x.forEach((n) => n.cancel());
    $("#panggung")?.classList.remove("main");
    $("#ss-kedok")?.replaceChildren();
  }, [token, router, $, siapkan]);

  const mainkan = useCallback(() => {
    const p = $("#panggung"), k0 = $("#ss-kartu");
    if (jalan.current || !p || !k0) return;
    setError(false);
    siapkan();
    p.classList.remove("napas"); p.classList.add("main");
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const f = p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "both" });
      jalan.current = [f]; f.onfinish = () => void selesai();
      return;
    }
    const { H, s, turun, y0, y1 } = awal.current, k = $("#ss-kartu2")!, list: Animation[] = [], pers = "perspective(760px) ";
    const an = (el: Element | null, kf: Keyframe[], o: KeyframeAnimationOptions = {}) => { if (!el) return; list.push(el.animate(kf, { duration: T, fill: "both", ...o })); };
    const sinIn = "cubic-bezier(.12,0,.39,0)", sinOut = "cubic-bezier(.61,1,.88,1)", naik = "cubic-bezier(.45,.02,.2,1)", besar = "cubic-bezier(.55,0,.12,1)";
    const t = (ms: number) => ms / T, B0 = 150, B1 = 620, B2 = 1130, N0 = 1300, N1 = 2420;
    an($("#ss-segel")?.firstElementChild ?? null, [{ transform: "scale(1)" }, { transform: "scale(.93)", offset: 0.5 }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" });
    root.current?.querySelectorAll(".kata").forEach((x) => an(x, [{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease" }));
    // tutup sisi luar terangkat ke arah tamu, lalu sisi dalam jatuh ke belakang
    an($("#ss-luar"), [{ transform: pers + "rotateX(0deg)", opacity: 1 }, { transform: pers + "rotateX(0deg)", opacity: 1, offset: t(B0), easing: sinIn }, { transform: pers + "rotateX(90deg)", opacity: 1, offset: t(B1) }, { transform: pers + "rotateX(90deg)", opacity: 0, offset: t(B1) + 0.0001 }, { transform: pers + "rotateX(90deg)", opacity: 0 }]);
    an($("#ss-dalam"), [{ transform: pers + "rotateX(-90deg)", opacity: 0 }, { transform: pers + "rotateX(-90deg)", opacity: 0, offset: t(B1) - 0.0001 }, { transform: pers + "rotateX(-90deg)", opacity: 1, offset: t(B1), easing: sinOut }, { transform: pers + "rotateX(0deg)", opacity: 1, offset: t(B2) }, { transform: pers + "rotateX(0deg)", opacity: 1 }]);
    an($("#ss-luar .gelap"), [{ opacity: 0 }, { opacity: 0, offset: t(B0) }, { opacity: 0.34, offset: t(B1) }, { opacity: 0.34 }]);
    an($("#ss-dalam .gelap"), [{ opacity: 0.5 }, { opacity: 0.5, offset: t(B1) }, { opacity: 0, offset: t(B2) }, { opacity: 0 }]);
    an($("#ss-bayang"), [{ opacity: 1, transform: "none" }, { opacity: 1, transform: "none", offset: t(B0) }, { opacity: 0, transform: "scaleY(.55)", offset: t(B1) }, { opacity: 0, transform: "scaleY(.55)" }]);
    // amplop turun sambil kartu naik, lalu amplop keluar layar dan kartu menjadi halaman
    const Y = (y: number) => `translateY(${y}px)`;
    for (const g of [$("#ss-g1"), $("#ss-g2")]) an(g, [{ transform: Y(0) }, { transform: Y(0), offset: t(N0), easing: naik }, { transform: Y(turun), offset: t(N1), easing: "cubic-bezier(.5,0,.8,.5)" }, { transform: Y(turun + H * 0.62), offset: t(3040) }, { transform: Y(turun + H * 0.62) }]);
    an($("#ss-kedok"), [{ transform: Y(0) }, { transform: Y(0), offset: t(N0), easing: naik }, { transform: Y(turun), offset: t(N1) }, { transform: Y(turun) }]);
    list.push(...lepasBurung());
    // animasi kartu harus yang terakhir di daftar: selesai() menunggu yang terakhir
    const K = (y: number, z: number) => `translateY(${y}px) scale(${z})`;
    an(k, [{ transform: K(y0, s) }, { transform: K(y0, s), offset: t(N0), easing: naik }, { transform: K(y1 - turun, s), offset: t(N1), easing: besar }, { transform: K(-turun, 1) }]);
    jalan.current = list;
    list[list.length - 1].onfinish = () => void selesai();
  }, [$, siapkan, selesai, token, lepasBurung]);

  const lompat = useCallback(() => { jalan.current?.forEach((x) => x.finish()); }, []);

  const tutupLagi = useCallback(() => {
    lewat.current?.forEach((x) => x.cancel());
    lewat.current = null;
    root.current?.querySelectorAll<HTMLElement>("#ss-pasangan .brg").forEach((b) => { b.removeAttribute("style"); b.querySelector("img")?.removeAttribute("style"); });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    setOpen(false);
    requestAnimationFrame(() => {
      const p = $("#panggung");
      p?.classList.add("napas");
      siapkan();
      if (p && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease" });
    });
  }, [$, siapkan]);

  // Kunci gulir selama amplop tampil.
  useEffect(() => {
    if (open) return;
    const h = document.documentElement, bo = document.body.style.overflow, ho = h.style.overflow;
    document.body.style.overflow = "hidden"; h.style.overflow = "hidden";
    return () => { document.body.style.overflow = bo; h.style.overflow = ho; };
  }, [open]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    tata();
    el.querySelectorAll<HTMLImageElement>("main img[data-fx]").forEach((im) => { if (!im.complete) im.addEventListener("load", tata, { once: true }); });
    document.fonts?.load?.('20px "Surat Della"', "Aa&").then(tata, () => {});
    document.fonts?.ready.then(tata);
    let lw = innerWidth, lh = innerHeight, raf = 0;
    const onResize = () => {
      if (innerWidth === lw && Math.abs(innerHeight - lh) < 130 && !$("#panggung")) return;
      lw = innerWidth; lh = innerHeight;
      if (jalan.current) lompat();
      tata(); cek();
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; cek(); }); };
    addEventListener("resize", onResize);
    addEventListener("scroll", onScroll, { passive: true });
    let lebarIsi = 0;
    const main = el.querySelector("main");
    const ro = new ResizeObserver(() => { const wd = main?.clientWidth ?? 0; if (wd !== lebarIsi) { lebarIsi = wd; if (!jalan.current) tata(); } });
    if (main) ro.observe(main);
    cek();
    return () => { removeEventListener("resize", onResize); removeEventListener("scroll", onScroll); ro.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [tata, cek, lompat, $]);

  useEffect(() => { if (open) cek(); }, [open, cek]);

  const ini = suratInitials(a, b, locale);
  return (
    <div ref={root} className={`theme-surat${open ? " buka" : ""}`} data-warna={warna} lang={locale}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: HIASAN }} />
      {!open && (
        <div id="panggung" className="napas" onClick={() => { if (jalan.current) lompat(); }}>
          <div className="cahaya" />
          <div className="set" id="ss-set">
            <div className="kata atas"><p>{w.dear}</p><b>{salutation}</b></div>
            <div className="grup" id="ss-g1">
              <div className="lantai" />
              <div className="dalam" id="ss-dalam"><img src={img("tutup-dalam")} alt="" /><div className="gelap" /></div>
              <img src={img("amp-belakang")} alt="" style={{ top: 0 }} />
            </div>
            <Burung warna={warna} n={5} sisi="meja" className="kawanan" id="ss-kawanan" />
            <div className="kedok" id="ss-kedok" />
            <div className="saku" id="ss-g2">
              <img src={img("amp-depan")} alt="" style={{ top: 0 }} />
              <img className="bayang" id="ss-bayang" src={img("bayang-tutup")} alt="" />
              <div className="luar" id="ss-luar">
                <img src={img("tutup-luar")} alt="" style={{ top: 0 }} /><div className="gelap" />
                <button type="button" id="ss-segel" aria-label={w.open} onClick={(e) => { e.stopPropagation(); mainkan(); }}>
                  <i><img src={img("segel")} alt="" /><b id="ss-inisial">{ini}</b></i>
                </button>
              </div>
            </div>
            <p className="kata ajak" role={error ? "alert" : undefined}>{error ? w.error : w.tap}</p>
          </div>
          <button type="button" id="ss-lewati" onClick={(e) => { e.stopPropagation(); lompat(); }}>{w.skip}</button>
        </div>
      )}
      <main id="ss-isi" inert={!open}>{children}</main>
      {replay && open && (
        <div className="alat">
          <button type="button" aria-label={w.replay} onClick={tutupLagi}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"><path d="M3.5 10.5 12 4l8.5 6.5V20h-17zM3.5 10.5 12 16l8.5-5.5" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
