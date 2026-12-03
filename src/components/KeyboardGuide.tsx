type Finger = "pinky" | "ring finger" | "middle finger" | "index finger";
type Key = { base: string; shifted: string; hand: "left" | "right"; finger: Finger };

const LEFT: Finger[] = ["pinky", "ring finger", "middle finger", "index finger", "index finger"];
const RIGHT: Finger[] = ["index finger", "index finger", "middle finger", "ring finger", "pinky"];

/** US QWERTY. `leftCount` is how many keys of the row the left hand presses. */
function row(base: string, shifted: string, leftCount = 5): Key[] {
  const extraLeft = leftCount - 5;
  return [...base].map((char, i) => {
    const left = i < leftCount;
    const finger = left ? LEFT[Math.max(i - extraLeft, 0)] : RIGHT[Math.min(i - leftCount, 4)];
    return { base: char, shifted: shifted[i], hand: left ? "left" : "right", finger };
  });
}

const ROWS: Key[][] = [
  row("`1234567890-=", "~!@#$%^&*()_+", 6),
  row("qwertyuiop[]\\", "QWERTYUIOP{}|"),
  row("asdfghjkl;'", 'ASDFGHJKL:"'),
  row("zxcvbnm,./", "ZXCVBNM<>?"),
];

function describe(char: string) {
  if (char === " ") return { name: "Space", hint: "either thumb" };
  if (char === "\n") return { name: "Enter", hint: "right pinky" };
  const key = ROWS.flat().find((k) => k.base === char || k.shifted === char);
  if (!key) return { name: char, hint: "" };
  const shift = key.shifted === char ? ` with ${key.hand === "left" ? "right" : "left"} Shift` : "";
  return { name: char, hint: `${key.hand} ${key.finger}${shift}` };
}

/** Shows where the next key is and which finger presses it. */
export function KeyboardGuide({ next }: { next: string }) {
  const { name, hint } = describe(next);
  const target = ROWS.flat().find((k) => k.shifted === next);
  const cap = (label: string, on: boolean, extra = "") => (
    <span key={label + extra} className={`guide-key ${extra}${on ? " next" : ""}`}>
      {label}
    </span>
  );

  return (
    <div className="keyboard-guide">
      <p>
        Next: <kbd>{name}</kbd> {hint}
      </p>
      <div aria-hidden="true" translate="no">
        {ROWS.map((keys, r) => (
          <div key={keys[0].base} className="guide-row">
            {r === 3 && cap("Shift", target?.hand === "right", "wide left")}
            {keys.map((k) =>
              cap(
                /[a-z]/.test(k.base) ? k.base : k.shifted === next ? k.shifted : k.base,
                k.base === next || k.shifted === next,
                k.base === "f" || k.base === "j" ? "bump" : ""
              )
            )}
            {r === 2 && cap("Enter", next === "\n", "wide")}
            {r === 3 && cap("Shift", target?.hand === "left", "wide right")}
          </div>
        ))}
        <div className="guide-row">{cap("Space", next === " ", "space")}</div>
      </div>
    </div>
  );
}
