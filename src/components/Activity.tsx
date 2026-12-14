import { useState } from "react";
import { activity } from "../engine/activity";
import { useAppStore } from "../store/useAppStore";

export function Activity() {
  const { attempts, typingResults } = useAppStore();
  const { current, longest, cells, weeks } = activity(attempts, typingResults, new Date());
  const [selected, setSelected] = useState(cells.length - 1);
  const describe = (cell: typeof cells[number]) =>
    `${cell.date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · ${cell.count} ${cell.count === 1 ? "completion" : "completions"}`;
  return (
    <section className="activity overview-card" aria-label="Practice activity">
      <div>
        <h2>Activity</h2>
        <span className="streak-value">{current} {current === 1 ? "day" : "days"}</span>
        <span className="overview-label">Current streak</span>
        <p>Longest · {longest} {longest === 1 ? "day" : "days"}</p>
        <small className="muted">Each solved exercise or finished typing drill counts once.</small>
      </div>
      <div className="calendar">
        <div className="calendar-head">
          <span>{weeks} weeks</span>
          <span className="scale">Less {[0, 1, 2, 3, 4].map((i) => <i key={i} data-level={i} />)} More</span>
        </div>
        <div className="week-grid" style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)` }}
          role="group" aria-label="Daily activity. Use arrow keys to explore.">
          {cells.map((cell, i) => (
            <button
              key={cell.day} title={describe(cell)} aria-label={describe(cell)} tabIndex={i === selected ? 0 : -1}
              data-level={Math.min(4, Math.ceil(Math.sqrt(cell.count)))}
              aria-pressed={i === selected} onClick={() => setSelected(i)}
              onFocus={() => setSelected(i)}
              onKeyDown={(e) => {
                const offsets: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
                if (!(e.key in offsets)) return;
                e.preventDefault();
                const target = e.currentTarget.parentElement?.children[i + offsets[e.key]];
                if (target instanceof HTMLElement) target.focus();
              }}
            />
          ))}
        </div>
        <div aria-live="polite">{describe(cells[selected] ?? cells[cells.length - 1])}</div>
      </div>
    </section>
  );
}
