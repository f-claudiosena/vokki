"use client";

// Página de Temas: miniaturas reais de cada tema, pré-visualização ao vivo
// no app inteiro e salvamento na conta (vale em qualquer aparelho).
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolverTema, TEMAS, type CoresCustom, type TemaSalvo } from "@/lib/temas";
import { salvarTema } from "@/app/(app)/temas/actions";

const CORES_PADRAO: CoresCustom = { primaria: "#c9a96e", fundo: "#f7f4ed" };

function aplicarNoApp(t: TemaSalvo) {
  const el = document.querySelector<HTMLElement>(".app-root");
  if (!el) return;
  const r = resolverTema(t);
  el.dataset.tema = r.id;
  if (r.escuro) el.dataset.escuro = "";
  else delete el.dataset.escuro;
  el.style.removeProperty("--c-pri");
  el.style.removeProperty("--c-fundo");
  for (const [k, v] of Object.entries(r.estilo ?? {})) el.style.setProperty(k, v);
}

const mesmo = (a: TemaSalvo, b: TemaSalvo) =>
  a.id === b.id && (a.id !== "custom" || (a.cores?.primaria === b.cores?.primaria && a.cores?.fundo === b.cores?.fundo));

function Miniatura({ tema }: { tema: TemaSalvo }) {
  const r = resolverTema(tema);
  return (
    <div className="tema-mini" data-tema={r.id} data-escuro={r.escuro ? "" : undefined}
      style={r.estilo as React.CSSProperties | undefined} aria-hidden="true">
      <div className="tema-fx" />
      <div className="mini-header"><span className="mini-marca" /><span className="mini-aba" /></div>
      <div className="mini-card">
        <span className="mini-avatar" />
        <span className="mini-linhas"><span className="mini-linha" /><span className="mini-linha curta" /></span>
      </div>
      <div className="mini-card"><span className="mini-linha" /><span className="mini-botao" /></div>
    </div>
  );
}

export function ThemeManager({ atual }: { atual: TemaSalvo }) {
  const router = useRouter();
  const [escolhido, setEscolhido] = useState<TemaSalvo>(atual);
  const [cores, setCores] = useState<CoresCustom>(atual.cores ?? CORES_PADRAO);
  const [msg, setMsg] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  const salvoRef = useRef(atual);
  salvoRef.current = atual;

  // Ao sair da página sem salvar, volta ao tema salvo.
  useEffect(() => () => aplicarNoApp(salvoRef.current), []);

  function escolher(t: TemaSalvo) {
    setEscolhido(t);
    setMsg(null);
    aplicarNoApp(t);
  }

  function mudarCor(campo: keyof CoresCustom, valor: string) {
    const novas = { ...cores, [campo]: valor };
    setCores(novas);
    escolher({ id: "custom", cores: novas });
  }

  function salvar() {
    start(async () => {
      const r = await salvarTema(escolhido);
      if (r.error) return setMsg(r.error);
      salvoRef.current = escolhido;
      setMsg("Tema salvo na sua conta.");
      router.refresh();
    });
  }

  function desfazer() {
    setEscolhido(atual);
    if (atual.cores) setCores(atual.cores);
    aplicarNoApp(atual);
    setMsg(null);
  }

  const alterado = !mesmo(escolhido, atual);
  const nomeEscolhido = escolhido.id === "custom" ? "Cores personalizadas" : TEMAS.find((t) => t.id === escolhido.id)?.nome;

  return (
    <div>
      <div className="view-header">
        <div>
          <div className="view-title">Temas</div>
          <div className="view-subtitle">Clique para ver no site inteiro. Salve para usar em qualquer aparelho.</div>
        </div>
      </div>

      <div className="tema-grid" role="radiogroup" aria-label="Temas">
        {TEMAS.map((t) => {
          const ativo = escolhido.id === t.id;
          return (
            <button key={t.id} type="button" role="radio" aria-checked={ativo}
              className={`tema-card ${ativo ? "ativo" : ""}`} onClick={() => escolher({ id: t.id })}>
              <Miniatura tema={{ id: t.id }} />
              <span className="tema-info">
                <span className="tema-nome">
                  {t.nome}
                  {atual.id === t.id && <span className="tema-selo">em uso</span>}
                </span>
                <span className="tema-insp">{t.inspiracao}</span>
              </span>
            </button>
          );
        })}

        <button type="button" role="radio" aria-checked={escolhido.id === "custom"}
          className={`tema-card ${escolhido.id === "custom" ? "ativo" : ""}`}
          onClick={() => escolher({ id: "custom", cores })}>
          <Miniatura tema={{ id: "custom", cores }} />
          <span className="tema-info">
            <span className="tema-nome">
              Cores personalizadas
              {atual.id === "custom" && <span className="tema-selo">em uso</span>}
            </span>
            <span className="tema-insp">Escolha a cor de destaque e a de fundo</span>
          </span>
        </button>
      </div>

      {escolhido.id === "custom" && (
        <div className="panel tema-cores">
          <label>
            <span className="form-label">Destaque (botões e links)</span>
            <input type="color" className="color-input" value={cores.primaria} onChange={(e) => mudarCor("primaria", e.target.value)} />
          </label>
          <label>
            <span className="form-label">Fundo</span>
            <input type="color" className="color-input" value={cores.fundo} onChange={(e) => mudarCor("fundo", e.target.value)} />
          </label>
          <p className="search-hint">Fundos escuros ativam texto claro automaticamente.</p>
        </div>
      )}

      <p className="search-hint tema-aviso">
        Temas inspirados em histórias que a galera curte, com arte original feita para o Vokki.
      </p>

      {(alterado || msg) && (
        <div className="tema-barra" role="status">
          <span>{msg ?? <>Pré-visualizando: <strong>{nomeEscolhido}</strong></>}</span>
          {alterado && (
            <span className="btn-row">
              <button type="button" className="btn btn-secondary btn-inline btn-small" onClick={desfazer} disabled={pendente}>Desfazer</button>
              <button type="button" className="btn btn-primary btn-inline btn-small" onClick={salvar} disabled={pendente}>
                {pendente ? "Salvando…" : "Salvar tema"}
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
