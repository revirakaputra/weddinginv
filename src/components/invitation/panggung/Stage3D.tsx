"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Panggung3D } from "./stage3d";

export type Stage3DHandle = { ready: () => boolean; open: () => Promise<void> };

/**
 * Lapisan 3D di atas panggung 2D. Bila perangkat sanggup, kanvas 3D dimuat belakangan lalu
 * elemen induknya diberi kelas pg-3d (CSS menyembunyikan gambar 2D). Bila tidak, versi 2D tetap tampil.
 * carryDelay: detik setelah panggung terlihat sebelum merpati membawa kain masuk.
 */
const Stage3D = forwardRef<Stage3DHandle, { start: "closed" | "open"; date?: string | null; carryDelay?: number }>(
  function Stage3D({ start, date, carryDelay }, ref) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const stage = useRef<Panggung3D | null>(null);

    useImperativeHandle(ref, () => ({
      ready: () => !!stage.current,
      open: () => new Promise<void>((resolve) => (stage.current ? stage.current.open(resolve) : resolve())),
    }), []);

    useEffect(() => {
      const el = canvas.current;
      const host = el?.parentElement;
      if (!el || !host) return;
      let cancelled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let seen: IntersectionObserver | undefined;
      if (new URLSearchParams(location.search).has("2d")) return; // untuk membandingkan dengan versi 2D
      import("./stage3d").then(({ canRun3D, createPanggung3D }) => {
        // Tidak berpindah ke 3D bila tamu sudah menekan Buka Undangan dan versi 2D sedang membuka tirai.
        if (cancelled || !canRun3D() || host.classList.contains("pg-opening")) return;
        try {
          stage.current = createPanggung3D(el, { start, date });
        } catch {
          return; // WebGL gagal: tetap 2D
        }
        host.classList.add("pg-3d");
        if (carryDelay !== undefined) {
          seen = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            seen?.disconnect();
            timer = setTimeout(() => stage.current?.carry(), carryDelay * 1000);
          }, { threshold: 0.28 });
          seen.observe(host);
        }
      }).catch(() => {});
      return () => {
        cancelled = true;
        clearTimeout(timer);
        seen?.disconnect();
        host.classList.remove("pg-3d");
        stage.current?.dispose();
        stage.current = null;
      };
    }, [start, date, carryDelay]);

    return <canvas ref={canvas} className="pg-canvas" aria-hidden="true" />;
  },
);

export default Stage3D;
