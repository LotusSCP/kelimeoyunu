import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ChainPack, Screen } from "../../shared/index.ts";

const ROUNDS: Screen[] = ["round1", "round2", "round3", "suddendeath", "final"];

export function sanitizePacks(input: unknown): ChainPack[] {
  if (!Array.isArray(input)) return [];
  const packs: ChainPack[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const pack = raw as Partial<ChainPack>;
    if (!pack.id || !Array.isArray(pack.links)) continue;
    const round = ROUNDS.includes(pack.round as Screen) ? (pack.round as Screen) : "round1";
    packs.push({
      id: String(pack.id).slice(0, 48),
      round,
      links: pack.links.slice(0, 20).map((link) => ({
        question: String(link?.question ?? "").slice(0, 280),
        answer: String(link?.answer ?? "").slice(0, 80),
        hint: link?.hint ? String(link.hint).slice(0, 80) : undefined,
      })),
    });
  }
  return packs;
}

const packsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../packs");

export function loadPacksFromDisk(): ChainPack[] {
  return readdirSync(packsDir)
    .filter((file) => file.endsWith(".json"))
    .sort()
    .map((file) => {
      const raw = readFileSync(path.join(packsDir, file), "utf8");
      return JSON.parse(raw) as ChainPack;
    });
}
