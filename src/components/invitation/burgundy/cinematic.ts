// CinematicCamera: timeline GSAP untuk intro pintu, dipisah per fase agar bisa dipakai tema lain.
import gsap from "gsap";
import type { EntranceConfig } from "./config";

export type SceneEls = {
  root: HTMLElement;
  bg: HTMLElement;
  scene: HTMLElement;
  doorL: HTMLElement;
  doorR: HTMLElement;
  shadeL: HTMLElement;
  shadeR: HTMLElement;
  seam: HTMLElement;
  hole: HTMLElement;
  intro: HTMLElement[];
  flowers: { left: HTMLElement | null; right: HTMLElement | null; tl: HTMLElement | null; tr: HTMLElement | null };
};

/** Fase 1 & 2: teks hilang, cahaya di celah, kamera sedikit maju, pintu berayun pada engselnya. */
export function openDoors(tl: gsap.core.Timeline, e: SceneEls, cfg: EntranceConfig, at = 0) {
  const T = cfg.timing;
  const dur = T.doorsEnd - T.doors;
  tl.to(e.intro, { autoAlpha: 0, y: -12, duration: 0.45, ease: "power2.in", stagger: 0.04 }, at + T.anticipation)
    .to(e.seam, { opacity: 1, duration: 0.5, ease: "power1.in" }, at + T.anticipation)
    .to(e.scene, { scale: 1.05, duration: 0.6, ease: "power2.out" }, at + T.anticipation)
    .to(e.bg, { scale: 1.06, duration: 0.6, ease: "power2.out" }, at + T.anticipation)
    // Pintu kiri berputar pada engsel kiri, kanan pada engsel kanan. Tidak bergeser, tidak memudar.
    .to(e.doorL, { rotationY: cfg.openAngle, duration: dur, ease: "power2.inOut" }, at + T.doors)
    .to(e.doorR, { rotationY: -cfg.openAngle, duration: dur, ease: "power2.inOut" }, at + T.doors)
    // Bayangan pintu menggelap saat menjauh dari cahaya.
    .to([e.shadeL, e.shadeR], { opacity: 0.62, duration: dur, ease: "power1.in" }, at + T.doors)
    .to(e.seam, { opacity: 0, scaleX: 40, duration: dur * 0.7, ease: "power2.out" }, at + T.doors + 0.2)
    .fromTo(e.hole, { filter: "brightness(0.55)" }, { filter: "brightness(1.15)", duration: dur, ease: "power1.out" }, at + T.doors);
  return tl;
}

/** Keadaan akhir fase 2 (dipakai saat halaman undangan melanjutkan dari halaman sampul). */
export function setOpened(e: SceneEls, cfg: EntranceConfig) {
  gsap.set(e.intro, { autoAlpha: 0 });
  gsap.set(e.scene, { scale: 1.05 });
  gsap.set(e.bg, { scale: 1.06 });
  gsap.set(e.doorL, { rotationY: cfg.openAngle });
  gsap.set(e.doorR, { rotationY: -cfg.openAngle });
  gsap.set([e.shadeL, e.shadeR], { opacity: 0.62 });
  gsap.set(e.seam, { opacity: 0 });
  gsap.set(e.hole, { filter: "brightness(1.15)" });
}

/** Fase 3: kamera masuk menembus pintu; bunga depan bergerak keluar layar lebih cepat (kedalaman). */
export function cameraThrough(tl: gsap.core.Timeline, e: SceneEls, cfg: EntranceConfig, at: number) {
  const T = cfg.timing;
  const dur = T.cameraEnd - T.camera;
  const vw = window.innerWidth;
  tl.to(e.scene, { scale: cfg.cameraScale, duration: dur, ease: "power2.in", transformOrigin: "50% 78%" }, at)
    .to(e.scene, { autoAlpha: 0, duration: dur * 0.35, ease: "power1.in" }, at + dur * 0.65)
    .to(e.bg, { scale: 1.0, duration: dur, ease: "power2.inOut" }, at);
  const out = (el: HTMLElement | null, x: number, y: number) =>
    el && tl.to(el, { x, y, scale: 1.35, autoAlpha: 0, duration: dur * 0.9, ease: "power2.in" }, at);
  out(e.flowers.left, -vw * 0.45, 120);
  out(e.flowers.right, vw * 0.45, 120);
  out(e.flowers.tl, -vw * 0.3, -140);
  out(e.flowers.tr, vw * 0.3, -140);
  return tl;
}

/** Fase 4: lapisan intro hilang, undangan utama tampil. */
export function revealPage(tl: gsap.core.Timeline, e: SceneEls, cfg: EntranceConfig, at: number) {
  const T = cfg.timing;
  tl.to(e.root, { autoAlpha: 0, duration: T.revealEnd - T.reveal, ease: "power1.out" }, at);
  return tl;
}
