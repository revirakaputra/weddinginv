"use client";

/** Select yang langsung mengirim form induknya saat diganti (tombol cadangan tersedia lewat <noscript>). */
export default function AutoSubmitSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
