import { randomInt, randomUUID } from "node:crypto";
import type { Database, Db } from "./db";
import { DESIGN_FONTS, DESIGN_LAYOUTS, DESIGN_MOTIONS, DESIGN_PALETTES, parseDesignStyle, validateDesignStyle, type DesignStyle } from "./designStyle";

export const MAX_DESIGN_REVISION = 4;
const SCHEDULED_QUEUE_LIMIT = 5;
const palettes = Object.keys(DESIGN_PALETTES) as DesignStyle["palette"][];

export type DesignCandidate = {
  id: string;
  parent_id: string | null;
  revision: number;
  name: string;
  style: string;
  source: "studio" | "openai";
  status: "pending" | "approved" | "rejected";
  feedback: string;
  design_slug: string | null;
  created_at: string;
};

export function getCandidate(db: Db, id: string) {
  return db.get<DesignCandidate>("SELECT * FROM design_candidates WHERE id = ?", id);
}

export function recentCandidates(db: Db) {
  return db.all<DesignCandidate>(
    "SELECT * FROM design_candidates ORDER BY (status = 'pending') DESC, created_at DESC, id DESC LIMIT 60",
  );
}

function pick<T>(items: readonly T[]) {
  return items[randomInt(items.length)];
}

const layoutLabels = { arch: "Arch", editorial: "Editorial", centered: "Maison" };
const fontLabels = { serif: "Edition", sans: "Modern", script: "Signature" };
const motionLabels = { rise: "Aube", fade: "Lumière", still: "Calme" };

function localConcept(feedback: string, previous: DesignStyle | null) {
  const note = feedback.toLowerCase();
  const preferred = palettes.find((key) => new RegExp(`\\b${key}\\b`).test(note))
    ?? ([["hijau", "sage"], ["biru", "blue"], ["merah muda", "pink"], ["marun", "burgundy"], ["ungu", "purple"],
      ["krem", "cream"], ["cokelat", "brown"], ["gelap", "navy"]] as const).find(([word]) => note.includes(word))?.[1];
  const simple = /minimal|sederhana|bersih/.test(note);
  const style: DesignStyle = {
    palette: preferred ?? pick(palettes.filter((key) => key !== previous?.palette)),
    layout: simple ? "centered" : pick(DESIGN_LAYOUTS.filter((key) => key !== previous?.layout)),
    font: simple ? "sans" : pick(DESIGN_FONTS.filter((key) => key !== previous?.font)),
    motion: /animasi.*(kurang|hapus)|tanpa animasi|statis/.test(note) ? "still"
      : pick(DESIGN_MOTIONS.filter((key) => key !== previous?.motion)),
  };
  return compileConcept(style, null, previous, "studio");
}

function compileConcept(style: DesignStyle, name: string | null, previous: DesignStyle | null, source: DesignCandidate["source"]) {
  const compiled = { ...style };
  // A revision must visibly differ even if the provider repeats the last composition.
  if (previous && compiled.palette === previous.palette && compiled.layout === previous.layout && compiled.font === previous.font) {
    compiled.layout = pick(DESIGN_LAYOUTS.filter((key) => key !== previous.layout));
  }
  return {
    style: JSON.stringify(compiled),
    name: name?.trim().slice(0, 65) || [
      DESIGN_PALETTES[compiled.palette].label, layoutLabels[compiled.layout], fontLabels[compiled.font], motionLabels[compiled.motion],
    ].join(" "),
    source,
  };
}

async function generateConcept(feedback: string, previous: DesignStyle | null) {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.DESIGN_STUDIO_MODEL;
  if (key && model) {
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({
          model,
          store: false,
          max_output_tokens: 500,
          instructions: "Design an elegant wedding invitation with the supplied visual options. Use the seller feedback as design direction. Return a short marketable design name and select a visibly different composition from the previous revision.",
          input: JSON.stringify({ feedback, previous }),
          text: { format: {
            type: "json_schema", name: "invitation_concept", strict: true,
            schema: {
              type: "object", additionalProperties: false,
              required: ["name", "palette", "layout", "font", "motion"],
              properties: {
                name: { type: "string" },
                palette: { type: "string", enum: palettes },
                layout: { type: "string", enum: DESIGN_LAYOUTS },
                font: { type: "string", enum: DESIGN_FONTS },
                motion: { type: "string", enum: DESIGN_MOTIONS },
              },
            },
          } },
        }),
      });
      if (response.ok) {
        const result = await response.json() as { output?: { content?: { type: string; text?: string }[] }[] };
        const output = result.output?.flatMap((item) => item.content ?? []).find((item) => item.type === "output_text");
        const concept = JSON.parse(output?.text ?? "null");
        const style = validateDesignStyle(concept);
        if (style) return compileConcept(style, typeof concept.name === "string" ? concept.name : null, previous, "openai");
      }
    } catch {
      // Keep generating reviewable drafts during provider outages.
    }
  }
  return localConcept(feedback, previous);
}

type Concept = Awaited<ReturnType<typeof generateConcept>>;

async function insertCandidate(db: Db, concept: Concept, parent?: DesignCandidate, scheduledDay?: string) {
  const id = randomUUID();
  await db.run(
    "INSERT INTO design_candidates (id, parent_id, revision, scheduled_day, name, style, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id, parent?.id, (parent?.revision ?? 0) + 1, scheduledDay, concept.name, concept.style, concept.source,
  );
  return id;
}

async function canSchedule(db: Db, day: string) {
  const alreadyCreated = await db.get("SELECT 1 FROM design_candidates WHERE scheduled_day = ?", day);
  if (alreadyCreated) return false;
  const row = await db.get<{ count: number }>("SELECT COUNT(*) AS count FROM design_candidates WHERE status = 'pending'");
  return (row?.count ?? 0) < SCHEDULED_QUEUE_LIMIT;
}

export async function generateCandidate(db: Database, feedback: string, scheduledDay?: string) {
  if (scheduledDay && !await canSchedule(db, scheduledDay)) return null;
  const concept = await generateConcept(feedback.trim().slice(0, 600), null);
  return db.tx(async (tx) => {
    if (scheduledDay && !await canSchedule(tx, scheduledDay)) return null;
    return insertCandidate(tx, concept, undefined, scheduledDay);
  });
}

export async function rejectCandidate(db: Database, id: string, adminId: string, feedback: string) {
  const candidate = await getCandidate(db, id);
  if (candidate?.status !== "pending") return undefined;
  const note = feedback.trim().slice(0, 600);
  const replacement = candidate.revision < MAX_DESIGN_REVISION
    ? await generateConcept(note, parseDesignStyle(candidate.style)) : null;
  return db.tx(async (tx) => {
    const result = await tx.run(
      "UPDATE design_candidates SET status = 'rejected', feedback = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ? AND status = 'pending'",
      note, adminId, new Date().toISOString(), id,
    );
    if (result.changes !== 1) return undefined;
    return replacement ? insertCandidate(tx, replacement, candidate) : null;
  });
}

export async function approveCandidate(db: Database, id: string, adminId: string) {
  return db.tx(async (tx) => {
    const candidate = await getCandidate(tx, id);
    if (candidate?.status !== "pending") return null;
    const style = parseDesignStyle(candidate.style);
    if (!style) throw new Error("Invalid design configuration");
    const palette = DESIGN_PALETTES[style.palette];
    const slug = `studio-${candidate.id}`;
    const now = new Date().toISOString();
    await tx.run(
      `INSERT INTO designs (slug, theme, name_id, name_en, category, colors, style, published, published_at)
       VALUES (?, 'klasik', ?, ?, ?, ?, ?, 1, ?)`,
      slug, candidate.name, candidate.name, palette.category, palette.colors, candidate.style, now,
    );
    await tx.run(
      "UPDATE design_candidates SET status = 'approved', design_slug = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?",
      slug, adminId, now, id,
    );
    return slug;
  });
}
