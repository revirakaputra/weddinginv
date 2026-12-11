"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Memuat ulang data server secara berkala agar RSVP terbaru tampil. */
export default function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && !document.querySelector("dialog[open]")) router.refresh();
    }, seconds * 1000);
    return () => clearInterval(t);
  }, [router, seconds]);
  return null;
}
