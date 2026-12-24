import type { Db } from "./db";

export async function deleteEvent(db: Db, eventId: string) {
  const files = await db.all<{ path: string }>(
    `SELECT photo_path AS path FROM events WHERE id = ? AND photo_path IS NOT NULL
     UNION SELECT music_path FROM events WHERE id = ? AND music_path IS NOT NULL
     UNION SELECT path FROM event_portraits WHERE event_id = ?
     UNION SELECT path FROM event_gallery WHERE event_id = ?
     UNION SELECT video_path FROM events WHERE id = ? AND video_path IS NOT NULL`, eventId, eventId, eventId, eventId, eventId,
  );
  // One statement keeps the checkout deletion and cascades atomic on D1.
  const result = await db.run("DELETE FROM events WHERE id = ?", eventId);
  return result.changes ? files.map(file => file.path) : [];
}
