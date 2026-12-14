import { splitCode } from "../engine/instruction";

export function Instruction({ text }: { text: string }) {
  return splitCode(text).map((part, i) =>
    i % 2 === 1 ? <code key={i}>{part}</code> : <span key={i}>{part}</span>
  );
}
