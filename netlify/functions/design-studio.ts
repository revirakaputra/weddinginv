import { openDb } from "../../src/lib/db";
import { generateCandidate } from "../../src/lib/designStudio";

export default async function designStudio() {
  const db = await openDb();
  try {
    const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
    await generateCandidate(db, "", day);
    return new Response(null, { status: 204 });
  } finally {
    db.close();
  }
}
