// Música nos posts: nome, artista, um trecho curto da letra e, se a pessoa quiser,
// o player oficial do Spotify, YouTube ou Deezer. Guardamos só a fonte e o id da
// faixa (validados aqui e no banco), nunca um endereço livre.

export type Fonte = "spotify" | "youtube" | "deezer";
export type Musica = { titulo: string; artista?: string; trecho?: string; fonte?: Fonte; faixa?: string };

export const LIMITES = { titulo: 120, artista: 120, trecho: 300 } as const;

export const NOME_FONTE: Record<Fonte, string> = { spotify: "Spotify", youtube: "YouTube", deezer: "Deezer" };

const PADRAO_FAIXA: Record<Fonte, RegExp> = {
  spotify: /^[A-Za-z0-9]{22}$/,
  youtube: /^[A-Za-z0-9_-]{11}$/,
  deezer: /^[0-9]{1,15}$/,
};

const ehFonte = (v: unknown): v is Fonte => typeof v === "string" && Object.hasOwn(PADRAO_FAIXA, v);

/** Lê um link do Spotify, YouTube (ou YouTube Music) ou Deezer. Devolve null se não reconhecer. */
export function lerLink(bruto: string): { fonte: Fonte; faixa: string } | null {
  let url: URL;
  try {
    url = new URL(bruto.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "");
  const partes = url.pathname.split("/").filter(Boolean);

  let r: { fonte: Fonte; faixa: string } | null = null;
  if (host === "open.spotify.com") {
    // open.spotify.com/track/ID ou open.spotify.com/intl-pt/track/ID
    const i = partes.indexOf("track");
    if (i >= 0 && partes[i + 1]) r = { fonte: "spotify", faixa: partes[i + 1] };
  } else if (host === "youtube.com" || host === "music.youtube.com") {
    const v = url.searchParams.get("v");
    if (v) r = { fonte: "youtube", faixa: v };
    else if ((partes[0] === "shorts" || partes[0] === "embed") && partes[1]) r = { fonte: "youtube", faixa: partes[1] };
  } else if (host === "youtu.be" && partes[0]) {
    r = { fonte: "youtube", faixa: partes[0] };
  } else if (host === "deezer.com") {
    // deezer.com/track/ID ou deezer.com/br/track/ID
    const i = partes.indexOf("track");
    if (i >= 0 && partes[i + 1]) r = { fonte: "deezer", faixa: partes[i + 1] };
  }
  return r && PADRAO_FAIXA[r.fonte].test(r.faixa) ? r : null;
}

/** Endereço do player oficial. Só é montado com fonte e faixa já validadas. */
export function enderecoPlayer(fonte: Fonte, faixa: string): string | null {
  if (!ehFonte(fonte) || !PADRAO_FAIXA[fonte].test(faixa)) return null;
  if (fonte === "spotify") return `https://open.spotify.com/embed/track/${faixa}`;
  if (fonte === "youtube") return `https://www.youtube-nocookie.com/embed/${faixa}`;
  return `https://widget.deezer.com/widget/auto/track/${faixa}`;
}

/** Confere uma música vinda do banco antes de exibir. */
export function musicaValida(bruta: unknown): Musica | null {
  if (!bruta || typeof bruta !== "object") return null;
  const m = bruta as Record<string, unknown>;
  const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const titulo = texto(m.titulo, LIMITES.titulo);
  if (!titulo) return null;
  const out: Musica = { titulo };
  const artista = texto(m.artista, LIMITES.artista);
  const trecho = texto(m.trecho, LIMITES.trecho);
  if (artista) out.artista = artista;
  if (trecho) out.trecho = trecho;
  const fonte = m.fonte;
  if (ehFonte(fonte) && typeof m.faixa === "string" && PADRAO_FAIXA[fonte].test(m.faixa)) {
    out.fonte = fonte;
    out.faixa = m.faixa;
  }
  return out;
}
