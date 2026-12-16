"use client";

import { useEffect } from "react";
import type { StorefrontStage } from "@/lib/analytics";

const logged = new Set<string>();
const browserKey = "storefront-visitor";
let browserId: string | undefined;

function visitorId() {
  if (browserId) return browserId;
  try {
    browserId = localStorage.getItem(browserKey) || crypto.randomUUID();
    localStorage.setItem(browserKey, browserId);
  } catch {
    browserId ??= crypto.randomUUID();
  }
  return browserId;
}

export default function StorefrontActivity({ stage, slug = "", embedded = false }: {
  stage: StorefrontStage; slug?: string; embedded?: boolean;
}) {
  useEffect(() => {
    function record() {
      if (document.visibilityState !== "visible") return;
      const month = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 7);
      const key = `${month}:${stage}:${slug}`;
      if (logged.has(key)) return;
      logged.add(key);
      void fetch("/api/storefront-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitor: visitorId(), stage, slug }),
        keepalive: true,
      }).then((response) => {
        if (!response.ok) logged.delete(key);
      }).catch(() => logged.delete(key));
    }

    if (embedded) {
      document.addEventListener("click", record);
      return () => document.removeEventListener("click", record);
    }
    record();
    document.addEventListener("visibilitychange", record);
    return () => document.removeEventListener("visibilitychange", record);
  }, [stage, slug, embedded]);

  return null;
}
