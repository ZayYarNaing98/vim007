import { useState } from "react";
import { VimEditor, type VimMode } from "../components/VimEditor";
import { VimStatusBar } from "../components/VimStatusBar";

const sample = `// Vim playground
const names = ["ada", "lin", "sam"];

function greet(name) {
  return "Hello, " + name;
}

names.forEach(name => console.log(greet(name)));`;

export function Playground() {
  const [code, setCode] = useState(sample);
  const [revision, setRevision] = useState(0);
  const [mode, setMode] = useState<VimMode>("normal");
  const [keys, setKeys] = useState(0);
  const reset = (value: string) => {
    setRevision((n) => n + 1);
    setCode(value);
    setKeys(0);
    setMode("normal");
  };
  return (
    <>
      <p>Press <kbd>i</kbd> to type or paste your own text. <kbd>Esc</kbd> returns to Normal mode.
        This scratch buffer clears when you leave.</p>
      <div className="editor-wrap playground">
        <VimEditor
          key={revision} initialCode={code} initialCursor={{ line: 0, ch: 0 }}
          touchKeys={["Esc", "Ctrl-r", "Ctrl-v", "Ctrl-a", "Ctrl-x"]}
          onModeChange={setMode} onKeystroke={() => setKeys((n) => n + 1)}
          onBlockedKey={() => {}} onStateChange={() => {}}
        />
        <VimStatusBar keystrokes={keys} mode={mode} />
      </div>
      <div className="typing-actions">
        <button className="btn btn-ghost" onClick={() => reset("")}>Clear buffer</button>
        <button className="btn btn-ghost" onClick={() => reset(sample)}>Restore sample</button>
      </div>
    </>
  );
}
