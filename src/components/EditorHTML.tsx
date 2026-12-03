"use client";

import { forwardRef, useImperativeHandle, useRef } from "react";

export type EditorHTMLRef = { limpar: () => void; html: () => string };

/**
 * Editor de texto com formatação para usar dentro de <form>.
 * O conteúdo vai num <input hidden name={name}>; o HTML é sanitizado no servidor.
 */
export const EditorHTML = forwardRef<EditorHTMLRef, {
  name: string;
  placeholder?: string;
  inicial?: string;
  rotulo: string;
  compacto?: boolean;
}>(function EditorHTML({ name, placeholder, inicial = "", rotulo, compacto }, ref) {
  const div = useRef<HTMLDivElement>(null);
  const oculto = useRef<HTMLInputElement>(null);
  const sync = () => {
    if (oculto.current && div.current) oculto.current.value = div.current.innerHTML;
  };

  useImperativeHandle(ref, () => ({
    limpar: () => {
      if (div.current) div.current.innerHTML = "";
      sync();
    },
    html: () => div.current?.innerHTML ?? "",
  }));

  function cmd(c: string, v?: string) {
    div.current?.focus();
    if (c === "createLink") {
      const url = window.prompt("Endereço do link (https://…):", "https://");
      if (url && /^https?:\/\//i.test(url)) document.execCommand("createLink", false, url);
    } else {
      document.execCommand(c, false, v);
    }
    sync();
  }

  return (
    <div className="editor-html">
      <div className="toolbar" role="toolbar" aria-label="Formatação">
        <button type="button" className="tool-btn" onClick={() => cmd("bold")} aria-label="Negrito"><b>B</b></button>
        <button type="button" className="tool-btn" onClick={() => cmd("italic")} aria-label="Itálico"><i>I</i></button>
        <button type="button" className="tool-btn" onClick={() => cmd("underline")} aria-label="Sublinhado"><u>U</u></button>
        {!compacto && (
          <>
            <div className="tool-divider" />
            <button type="button" className="tool-btn" onClick={() => cmd("formatBlock", "h3")}>Título</button>
            <button type="button" className="tool-btn" onClick={() => cmd("formatBlock", "blockquote")}>Citação</button>
          </>
        )}
        <div className="tool-divider" />
        <button type="button" className="tool-btn" onClick={() => cmd("insertUnorderedList")}>• Lista</button>
        <button type="button" className="tool-btn" onClick={() => cmd("createLink")}>Link</button>
      </div>
      <div
        ref={div}
        className={`recado-composer-input ${compacto ? "" : "editor-alto"}`}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={rotulo}
        data-placeholder={placeholder}
        onInput={sync}
        onBlur={sync}
        dangerouslySetInnerHTML={{ __html: inicial }}
      />
      <input ref={oculto} type="hidden" name={name} defaultValue={inicial} />
    </div>
  );
});
