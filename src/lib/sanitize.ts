import sanitizeHtml from "sanitize-html";

// Sanitizador por LISTA BRANCA: só passa o que está explicitamente permitido.
// (A versão antiga removia coisas perigosas por regex — abordagem de lista negra,
// fácil de burlar com variações como <img/src=x/onerror=...> ou "java&#x73;cript:".)
// Roda no servidor (ao exibir) e no navegador (pré-visualização do editor).

const ESTILOS_PERMITIDOS: Record<string, RegExp[]> = (() => {
  const cor = [/^#(0x)?[0-9a-f]+$/i, /^rgba?\([\d\s.,%]+\)$/i, /^[a-z]+$/i];
  const medida = [/^-?\d+(\.\d+)?(px|em|rem|%)?$/];
  return {
    color: cor,
    "background-color": cor,
    "text-align": [/^(left|right|center|justify)$/],
    "font-size": medida,
    "font-weight": [/^(normal|bold|[1-9]00)$/],
    "font-style": [/^(normal|italic)$/],
    "text-decoration": [/^(none|underline|line-through)$/],
  };
})();

const OPCOES: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "hr", "div", "span", "b", "strong", "i", "em", "u", "s", "strike", "small", "sub", "sup",
    "h1", "h2", "h3", "h4", "blockquote", "pre", "code", "ul", "ol", "li", "a", "img", "center",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    img: ["src", "alt", "width", "height"],
    "*": ["style"],
  },
  allowedStyles: { "*": ESTILOS_PERMITIDOS },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["https"] },
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer nofollow" }),
  },
};

/** HTML rico (bios, posts, fichas, recados): mantém formatação segura. */
export function sanitizeHTML(html: string | null | undefined): string {
  if (!html) return "";
  return sanitizeHtml(String(html), OPCOES);
}

/** Verdadeiro quando o HTML não tem texto nem imagem (ex.: "<p><br></p>"). */
export function isEmptyHTML(html: string | null | undefined): boolean {
  if (!html) return true;
  if (/<img\s/i.test(html)) return false;
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;/g, " ").trim() === "";
}

/** Converte HTML em texto puro (prévias, limites de caracteres). */
export function stripHTML(html: string | null | undefined): string {
  if (!html) return "";
  return sanitizeHtml(String(html), { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
}

// Helpers leves (sem sanitize-html), seguros para o navegador.
export { safeImageUrl, safeHexColor } from "./safe";
