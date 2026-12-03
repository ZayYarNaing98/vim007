import data from "./drills.json";

export type Level = {
  id: string;
  title: string;
  summary: string;
  /** Speed needed to pass a drill of this level. */
  goalWpm: number;
  /** When the on-screen keyboard helps. */
  guide: "always" | "after-mistake" | "never";
};

export type Drill = {
  slug: string;
  title: string;
  level: string;
  summary: string;
  /** Placed between items: a space for words, a line break for whole lines. */
  separator: string;
  /** How many items one run uses. */
  count: number;
  items: string[];
};

export const levels = data.levels as Level[];

/** In order of difficulty: all drills of one level, then the next. */
export const drills: Drill[] = data.drills;

export function levelOf(drill: Drill): Level {
  return levels.find((l) => l.id === drill.level)!;
}

export function getDrill(slug: string): Drill | undefined {
  return drills.find((d) => d.slug === slug);
}

/** Pick a fresh random text, so a drill trains the keys and not one memorised passage. */
export function drillText(drill: Drill): string {
  const pool = [...drill.items];
  const picked: string[] = [];
  while (picked.length < drill.count && pool.length > 0) {
    picked.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  }
  return picked.join(drill.separator);
}
