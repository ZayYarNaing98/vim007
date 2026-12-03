import data from "./drills.json";

export type Drill = {
  slug: string;
  title: string;
  group: string;
  summary: string;
  /** Placed between items: a space for words, a line break for whole lines. */
  separator: string;
  /** How many items one run uses. */
  count: number;
  items: string[];
};

export const drills: Drill[] = data;

export const drillGroups = [...new Set(drills.map((d) => d.group))];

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
