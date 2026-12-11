"use client";

import { useState } from "react";

export default function CopyButton({ text, label = "Salin", className = "btn-secondary" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState<null | "ok" | "fail">(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone("ok");
    } catch {
      setDone("fail");
    }
    setTimeout(() => setDone(null), 2500);
  }
  return (
    <button type="button" onClick={copy} className={className} aria-live="polite">
      {done === "ok" ? "Tersalin ✓" : done === "fail" ? "Gagal menyalin" : label}
    </button>
  );
}
