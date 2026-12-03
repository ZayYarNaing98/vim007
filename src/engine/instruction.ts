/**
 * Split text into plain parts (even positions) and `code` parts (odd positions).
 * As in Markdown, double backticks hold code that contains a backtick: `` ci` ``.
 */
export function splitCode(text: string): string[] {
  return text
    .split(/(``.+?``|`[^`]+`)/)
    .map((part, i) => {
      if (i % 2 === 0) return part;
      return part.startsWith("``") ? part.slice(2, -2).replace(/^ (.+) $/, "$1") : part.slice(1, -1);
    });
}
