"use client";

import { useState } from "react";

export default function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="mt-3 inline-flex min-h-10 items-center rounded-full border border-gold-500 px-4 text-sm font-semibold text-gold-700 hover:bg-gold-300/20"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text.replace(/\s/g, ""));
          setOk(true);
          setTimeout(() => setOk(false), 2000);
        } catch {
          window.prompt(label, text);
        }
      }}
    >
      {ok ? done : label}
    </button>
  );
}
