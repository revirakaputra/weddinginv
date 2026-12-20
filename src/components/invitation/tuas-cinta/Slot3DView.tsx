"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Slot3D } from "./slot3d";

export type Slot3DHandle = Pick<Slot3D, "spin" | "pull" | "win"> & { ready: () => boolean };

/**
 * Lapisan 3D di atas mesin 2D. Bila perangkat sanggup, kanvas three.js dimuat belakangan lalu mesin diberi
 * kelas tc-3d (CSS menyembunyikan bagian 2D). Bila tidak, versi 2D tetap tampil dan tetap bisa dimainkan.
 */
const Slot3DView = forwardRef<Slot3DHandle, { values: [string, string, string]; onLever?: () => void; interactive?: boolean }>(
  function Slot3DView({ values, onLever, interactive = true }, ref) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const slot = useRef<Slot3D | null>(null);
    const lever = useRef(onLever);
    useEffect(() => { lever.current = onLever; }, [onLever]);

    useImperativeHandle(ref, () => ({
      ready: () => !!slot.current,
      spin: (...a) => slot.current?.spin(...a),
      pull: () => slot.current?.pull(),
      win: () => slot.current?.win(),
    }), []);

    useEffect(() => {
      const el = canvas.current;
      const host = el?.parentElement;
      if (!el || !host) return;
      let cancelled = false;
      if (new URLSearchParams(location.search).has("2d")) return; // untuk membandingkan dengan versi 2D
      Promise.all([import("./slot3d"), document.fonts?.load('600 120px "Cormorant Garamond"').catch(() => null)]).then(([{ canRun3D, createSlot3D }]) => {
        // Jangan berpindah ke 3D bila gulungan 2D sudah berputar.
        if (cancelled || !canRun3D() || host.closest("[data-step]")?.getAttribute("data-step")?.startsWith("spin")) return;
        try {
          slot.current = createSlot3D(el, { values, interactive, onLever: () => lever.current?.() });
        } catch {
          return; // WebGL gagal: tetap 2D
        }
        host.classList.add("tc-3d");
      });
      return () => {
        cancelled = true;
        slot.current?.dispose();
        slot.current = null;
        host.classList.remove("tc-3d");
      };
      // nilai awal hanya dipakai saat mesin dibuat
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return <canvas ref={canvas} className="tc-canvas" aria-hidden="true" />;
  },
);

export default Slot3DView;
