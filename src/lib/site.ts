// Dados do site usados nos Termos, na Política de Privacidade e no aceite.

/** Mude a versão quando os Termos mudarem: todo mundo aceita de novo no próximo acesso. */
export const TERMOS_VERSAO = "2026-12-04-conteudo";
export const TERMOS_DATA = "4 de dezembro de 2026";

/**
 * E-mail para pedidos de privacidade (LGPD) e denúncias urgentes.
 * Defina NEXT_PUBLIC_VOKKI_CONTATO no .env (ou nas variáveis da Vercel).
 */
export const CONTATO_EMAIL = process.env.NEXT_PUBLIC_VOKKI_CONTATO ?? "";

export const IDADE_MINIMA = 18;

export type Aceite = { versao: string; em: string };

/** O aceite salvo na conta vale para a versão atual dos Termos? */
export function aceiteValido(bruto: unknown): boolean {
  const a = bruto as Partial<Aceite> | null | undefined;
  return !!a && a.versao === TERMOS_VERSAO;
}

/** Idade completa (em anos) numa data, a partir de "AAAA-MM-DD". */
export function idade(nascimento: string, hoje = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nascimento);
  if (!m) return null;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(Date.UTC(a, mes - 1, d));
  if (data.getUTCMonth() !== mes - 1 || a < 1900 || data > hoje) return null;
  let anos = hoje.getUTCFullYear() - a;
  const mesHoje = hoje.getUTCMonth() + 1;
  if (mesHoje < mes || (mesHoje === mes && hoje.getUTCDate() < d)) anos--;
  return anos;
}

/** APK do app Android: sempre a versão mais nova publicada pelo GitHub Actions (.github/workflows/apk.yml). */
export const APK_URL = "https://github.com/f-claudiosena/vokki/releases/latest/download/vokki.apk";
