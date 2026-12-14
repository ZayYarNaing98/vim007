import { useCallback, useEffect, useMemo, useRef } from "react";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { vim, getCM } from "@replit/codemirror-vim";
import { javascript } from "@codemirror/lang-javascript";
import { EditorView, type ViewUpdate } from "@codemirror/view";
import { Prec } from "@codemirror/state";
import type { CursorPos } from "../lessons/types";
import { useThemeStore } from "../store/useThemeStore";

export type VimMode = "normal" | "insert" | "visual";

type Props = {
  initialCode: string;
  initialCursor: CursorPos;
  allowedKeys?: string[];
  disabled?: boolean;
  /** Keys offered as buttons on touch screens, such as "Esc" and "Ctrl-r". */
  touchKeys: string[];
  onStateChange: (buffer: string, cursor: CursorPos) => void;
  onKeystroke: (key: string) => void;
  onModeChange: (mode: VimMode) => void;
  onBlockedKey: (key: string) => void;
};

const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock"]);
// Escape must always work so users can never get stuck in Insert mode.
const ALWAYS_ALLOWED = new Set(["Escape"]);
// What phone keyboards report instead of the key; the character follows as text input.
const UNKNOWN_KEYS = new Set(["Unidentified", "Process"]);

/** Make a phone keyboard drop the word it is building, so it is not sent again with the next key. */
function endComposition(view: EditorView) {
  view.contentDOM.blur();
  view.focus();
}

/** The input of Vim's `/` and `:` prompt, when it is open. */
function promptOf(view: EditorView) {
  return view.dom.querySelector<HTMLInputElement>(".cm-panels input");
}

/** Press a key in the editor, or in Vim's `/` and `:` prompt when that is open. */
function pressKey(view: EditorView, label: string) {
  const ctrl = label.startsWith("Ctrl-");
  const key = label === "Esc" ? "Escape" : label.slice("Ctrl-".length);
  const prompt = promptOf(view);
  if (!prompt && view.composing) endComposition(view);
  const event = new KeyboardEvent("keydown", {
    key,
    code: ctrl ? `Key${key.toUpperCase()}` : key,
    keyCode: ctrl ? key.toUpperCase().charCodeAt(0) : 27,
    ctrlKey: ctrl,
    bubbles: true,
    cancelable: true,
  });
  (prompt ?? view.contentDOM).dispatchEvent(event);
  if (!prompt) view.focus();
}

export function VimEditor({
  initialCode,
  initialCursor,
  allowedKeys,
  disabled = false,
  touchKeys,
  onStateChange,
  onKeystroke,
  onModeChange,
  onBlockedKey,
}: Props) {
  const theme = useThemeStore((s) => s.theme);
  const callbacksRef = useRef({ onKeystroke, onBlockedKey, allowedKeys, disabled });
  callbacksRef.current = { onKeystroke, onBlockedKey, allowedKeys, disabled };

  // The last keydown did not name its key, so the next text input is the keystroke.
  const unknownKeyRef = useRef(false);

  const extensions = useMemo(
    () => [
      // Key filter runs before Vim sees the event.
      Prec.highest(
        EditorView.domEventHandlers({
          keydown: (event) => {
            const { onKeystroke, onBlockedKey, allowedKeys, disabled } = callbacksRef.current;

            // Ctrl-w closes the browser tab; Ctrl-r (Vim redo) reloads the page.
            if (event.ctrlKey && ["w", "r"].includes(event.key.toLowerCase())) {
              event.preventDefault();
            }
            if (MODIFIER_KEYS.has(event.key)) return false;
            unknownKeyRef.current = UNKNOWN_KEYS.has(event.key);
            if (disabled) {
              event.preventDefault();
              return true;
            }
            if (unknownKeyRef.current) return false;
            if (
              allowedKeys &&
              !allowedKeys.includes(event.key) &&
              !ALWAYS_ALLOWED.has(event.key)
            ) {
              event.preventDefault();
              onBlockedKey(event.key);
              return true; // swallow the event
            }
            onKeystroke(event.key);
            return false;
          },
        })
      ),
      // The same filter for phone keyboards, also before Vim.
      Prec.highest(
        EditorView.inputHandler.of((view, _from, _to, text) => {
          if (!unknownKeyRef.current) return false;
          const { onKeystroke, onBlockedKey, allowedKeys, disabled } = callbacksRef.current;
          if (disabled) return true;
          const blocked = [...text].find((char) => allowedKeys && !allowedKeys.includes(char));
          if (blocked !== undefined) {
            onBlockedKey(blocked);
            endComposition(view);
            return true;
          }
          for (const char of text) onKeystroke(char);
          // Vim ends the composition by focusing the editor, also when the key opened its prompt.
          setTimeout(() => promptOf(view)?.focus());
          return false;
        })
      ),
      // Before the default keymaps, which would take Ctrl-a (select all) and the
      // first Esc after a block edit (drop the extra cursors).
      Prec.high(vim()),
      javascript(),
    ],
    []
  );

  const editorRef = useRef<ReactCodeMirrorRef>(null);

  // Set the initial cursor and bind the mode listener once the view exists.
  // Runs as an effect (not onCreateEditor) so it survives StrictMode's
  // mount/unmount/remount cycle, where onCreateEditor fires on a view that
  // is immediately destroyed.
  useEffect(() => {
    let cancelled = false;
    const init = () => {
      if (cancelled) return;
      const view = editorRef.current?.view;
      // Wait until the document is actually loaded: the value prop can be
      // applied after view creation, and that replacement moves the cursor,
      // clobbering any selection dispatched too early.
      if (!view || view.state.doc.toString() !== initialCode) {
        requestAnimationFrame(init);
        return;
      }
      const line = view.state.doc.line(
        Math.min(initialCursor.line + 1, view.state.doc.lines)
      );
      const pos = Math.min(line.from + initialCursor.ch, line.to);
      view.dispatch({ selection: { anchor: pos } });
      view.focus();

      const cm = getCM(view);
      if (cm) {
        cm.on("vim-mode-change", (ev: { mode: string }) => {
          onModeChange(ev.mode as VimMode);
        });
      }
    };
    requestAnimationFrame(init);
    return () => {
      cancelled = true;
    };
    // Remounted via key= for every exercise/attempt, so run-once is safe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdate = useCallback(
    (update: ViewUpdate) => {
      if (!update.docChanged && !update.selectionSet) return;
      const state = update.state;
      const pos = state.selection.main.head;
      const line = state.doc.lineAt(pos);
      onStateChange(state.doc.toString(), {
        line: line.number - 1,
        ch: pos - line.from,
      });
    },
    [onStateChange]
  );

  // Keys typed into Vim's search/ex prompt (`/`, `:`) land on an <input>
  // in the editor's panel, outside contentDOM, so the domEventHandlers
  // counter never sees them. Count them before Vim consumes Enter and closes the prompt.
  const handlePanelKeyDown = useCallback((event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (target.tagName !== "INPUT") return;
    const { onKeystroke, disabled } = callbacksRef.current;
    if (!disabled && !MODIFIER_KEYS.has(event.key)) {
      onKeystroke(event.key);
    }
  }, []);

  return (
    <div onKeyDownCapture={handlePanelKeyDown}>
      <CodeMirror
        ref={editorRef}
        value={initialCode}
        height="320px"
        theme={theme}
        extensions={extensions}
        onUpdate={handleUpdate}
        editable={!disabled}
        basicSetup={{
          lineNumbers: true,
          highlightActiveLine: true,
          foldGutter: false,
          autocompletion: false,
        }}
      />
      <div className="touch-keys">
        {touchKeys.map((label) => (
          <button
            key={label}
            type="button"
            className="btn"
            disabled={disabled}
            // Keep the focus in the editor, so the phone's keyboard stays open.
            onPointerDown={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const view = editorRef.current?.view;
              if (view) pressKey(view, label);
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
