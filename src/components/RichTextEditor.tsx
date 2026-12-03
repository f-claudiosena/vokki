"use client";

import { useRef, useState } from "react";
import { sanitizeHTML } from "@/lib/sanitize";

export function RichTextEditor({
  name,
  initialValue,
  placeholder,
}: {
  name: string;
  initialValue?: string;
  placeholder?: string;
}) {
  const [mode, setMode] = useState<"simple" | "advanced">("simple");
  const [hiddenValue, setHiddenValue] = useState(initialValue || "");
  const editorRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function switchMode(next: "simple" | "advanced") {
    if (next === mode) return;
    if (next === "advanced" && editorRef.current) {
      const html = editorRef.current.innerHTML.trim();
      if (textareaRef.current) textareaRef.current.value = html;
      setHiddenValue(html);
    } else if (next === "simple" && textareaRef.current && editorRef.current) {
      const clean = sanitizeHTML(textareaRef.current.value);
      editorRef.current.innerHTML = clean;
      setHiddenValue(clean);
    }
    setMode(next);
  }

  function runCmd(cmd: string, val?: string) {
    editorRef.current?.focus();
    if (cmd === "createLink") {
      const url = window.prompt("Endereço do link:", "https://");
      if (url) document.execCommand("createLink", false, url);
    } else if (cmd === "formatBlock") {
      document.execCommand("formatBlock", false, val);
    } else {
      document.execCommand(cmd, false, undefined);
    }
    if (editorRef.current) setHiddenValue(editorRef.current.innerHTML);
  }

  return (
    <div>
      <div className="mode-toggle">
        <span className="mode-label">Modo</span>
        <button
          type="button"
          className={`mode-btn ${mode === "simple" ? "active" : ""}`}
          onClick={() => switchMode("simple")}
        >
          Simples
        </button>
        <button
          type="button"
          className={`mode-btn ${mode === "advanced" ? "active" : ""}`}
          onClick={() => switchMode("advanced")}
        >
          Avançado HTML
        </button>
      </div>

      {mode === "simple" && (
        <div className="toolbar">
          <button type="button" className="tool-btn" onClick={() => runCmd("bold")}>
            <b>B</b>
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("italic")}>
            <i>I</i>
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("underline")}>
            <u>U</u>
          </button>
          <div className="tool-divider" />
          <button type="button" className="tool-btn" onClick={() => runCmd("formatBlock", "h2")}>
            Título
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("formatBlock", "p")}>
            Texto
          </button>
          <div className="tool-divider" />
          <button type="button" className="tool-btn" onClick={() => runCmd("justifyLeft")}>
            ⬅
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("justifyCenter")}>
            ⬌
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("justifyRight")}>
            ➡
          </button>
          <div className="tool-divider" />
          <button type="button" className="tool-btn" onClick={() => runCmd("insertUnorderedList")}>
            • Lista
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("insertOrderedList")}>
            1. Lista
          </button>
          <button type="button" className="tool-btn" onClick={() => runCmd("createLink")}>
            🔗 Link
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        className={`composer-editor ${mode !== "simple" ? "hide" : ""}`}
        contentEditable
        data-placeholder={placeholder}
        suppressContentEditableWarning
        onInput={() => {
          if (editorRef.current) setHiddenValue(editorRef.current.innerHTML);
        }}
        dangerouslySetInnerHTML={{ __html: sanitizeHTML(initialValue) }}
      />
      <textarea
        ref={textareaRef}
        className={`composer-textarea ${mode === "advanced" ? "show" : ""}`}
        placeholder="<p>Escreva em HTML5 livre...</p>"
        onChange={(e) => setHiddenValue(e.target.value)}
      />

      {/* É este campo escondido que viaja com o <form> até a Server Action. */}
      <input type="hidden" name={name} value={hiddenValue} readOnly />
    </div>
  );
}
