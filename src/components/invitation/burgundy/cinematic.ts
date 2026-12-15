// Timeline GSAP untuk ayunan pintu dan transisi ke undangan.
import gsap from "gsap";
import { REVEAL_EVENT, type EntranceConfig } from "./config";

export type SceneEls = {
  root: HTMLElement;
  bg: HTMLElement;
  scene: HTMLElement;
  doorL: HTMLElement;
  doorR: HTMLElement;
  seam: HTMLElement;
  room: HTMLElement;
  roomArt: HTMLElement;
  light: HTMLElement;
  copy: HTMLElement[];
};

export function openDoors(tl: gsap.core.Timeline, e: SceneEls, cfg: EntranceConfig) {
  const T = cfg.timing;
  const duration = T.doorsEnd - T.doors;
  tl.to(e.copy, { autoAlpha: 0, y: -6, duration: 0.26, stagger: 0.024, ease: "power1.in" }, 0)
    .to(e.seam, { opacity: 0.73, duration: 0.23, ease: "sine.out" }, 0)
    .to(e.seam, { opacity: 0, duration: 0.23 }, T.doors + 0.12)
    .to(e.doorL, { rotationY: cfg.openAngle, duration, ease: "power2.inOut" }, T.doors)
    .to(e.doorR, { rotationY: -cfg.openAngle, duration, ease: "power2.inOut" }, T.doors)
    .to([e.doorL, e.doorR], { filter: "brightness(0.66)", duration, ease: "sine.in" }, T.doors)
    .to(e.room, { opacity: 1, duration: duration * 0.8, ease: "sine.out" }, T.doors + 0.1);
}

export function setOpened(e: SceneEls, cfg: EntranceConfig) {
  gsap.set(e.copy, { autoAlpha: 0 });
  gsap.set(e.doorL, { rotationY: cfg.openAngle, filter: "brightness(0.66)" });
  gsap.set(e.doorR, { rotationY: -cfg.openAngle, filter: "brightness(0.66)" });
  gsap.set(e.seam, { opacity: 0 });
  gsap.set(e.room, { opacity: 1 });
}

export function cameraThrough(tl: gsap.core.Timeline, e: SceneEls, cfg: EntranceConfig, at: number) {
  const T = cfg.timing;
  const duration = T.cameraEnd - T.camera;
  const flashRise = duration / 2;
  const flashStart = at + flashRise;
  const viewport = e.root.getBoundingClientRect();
  const scene = e.scene.getBoundingClientRect();
  const opening = e.room.getBoundingClientRect();
  const centerX = opening.left + opening.width / 2;
  const centerY = opening.top + opening.height / 2;
  // Sisakan sedikit ruang di luar viewport agar kusen dan sisi pintu ikut keluar.
  const scale = Math.max(viewport.width / opening.width, viewport.height / opening.height) * 1.1;
  tl.to(e.scene, {
    scale,
    x: viewport.left + viewport.width / 2 - centerX,
    y: viewport.top + viewport.height / 2 - centerY,
    transformOrigin: `${centerX - scene.left}px ${centerY - scene.top}px`,
    duration,
    ease: "sine.inOut",
  }, at)
    .to(e.roomArt, { scale: 1.025, duration, ease: "sine.inOut", transformOrigin: "50% 51%" }, at)
    .to(e.bg, { scale: 1.055, duration, ease: "sine.inOut" }, at)
    .to(e.light, { opacity: 0.93, duration: flashRise, ease: "sine.inOut" }, flashStart)
    .call(() => window.dispatchEvent(new Event(REVEAL_EVENT + ":start")), [], flashStart + 0.15)
    .to(e.root, { autoAlpha: 0, duration: 0.61, ease: "sine.inOut" }, flashStart + flashRise * 0.66)
    .to(e.light, { opacity: 0, duration: 0.74, ease: "sine.inOut" }, at + duration + 0.04);
}
