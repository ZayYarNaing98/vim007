import { Link, useSearchParams } from "react-router-dom";
import { byExercise, categories } from "../lessons";
import { commands } from "../lessons/commands";
import { exerciseUrl } from "../engine/practice";

export default function CheatSheet() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const term = query.trim();
  const update = (name: string, value: string) => {
    const changed = new URLSearchParams(params);
    if (value) changed.set(name, value);
    else changed.delete(name);
    setParams(changed, { replace: true });
  };
  const matches = commands.filter(([keys, description, id]) => {
    const { lesson } = byExercise.get(id)!;
    if (category && lesson.category !== category) return false;
    return keys.includes(term) || (term.length > 1 &&
      `${description} ${lesson.title} ${lesson.category}`.toLowerCase().includes(term.toLowerCase()));
  }).sort(([a], [b]) => Number(b === term) - Number(a === term));

  return (
    <div className="page">
      <div className="hero">
        <p className="hero-eyebrow">Quick reference</p>
        <h1>Vim cheat sheet</h1>
        <p className="hero-sub">Search by command or action. Keys are case-sensitive. Try any example in the editor.</p>
      </div>
      <div className="command-filters">
        <input type="search" aria-label="Search commands" placeholder="Try ciw, delete or search"
          value={query} onChange={(e) => update("q", e.target.value)} />
        <select aria-label="Filter by skill" value={category} onChange={(e) => update("category", e.target.value)}>
          <option value="">All skills</option>
          {categories.map((c) => <option value={c} key={c}>{c.replaceAll("-", " ")}</option>)}
        </select>
      </div>
      <p className="muted" role="status">{matches.length} of {commands.length} examples</p>
      {matches.length === 0 && (
        <button className="btn" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
      )}
      <div className="command-list">
        {matches.map(([keys, description, id]) => (
          <Link key={keys} to={exerciseUrl(byExercise.get(id)!)} className="command-row">
            <kbd translate="no">{keys}</kbd>
            <span>{description}</span>
            <span className="text-link">Try →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
