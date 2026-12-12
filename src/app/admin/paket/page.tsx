import { redirect } from "next/navigation";

// Harga paket kini diatur di halaman Toko & promo.
export default function PackagesPage() {
  redirect("/admin/toko");
}
