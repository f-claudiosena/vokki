"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reduzirImagem } from "@/lib/image-processing";
import { EditorHTML } from "@/components/EditorHTML";

type Valores = {
  name: string;
  description: string;
  privacy: string;
  is_adult: boolean;
  theme_color: string;
  rules: string;
  perm_topicos: string;
  perm_enquetes: string;
  perm_eventos: string;
  perm_responder: string;
  cover_url: string | null;
  background_url: string | null;
};

const PADRAO: Valores = {
  name: "", description: "", privacy: "publica", is_adult: false, theme_color: "#a8893f", rules: "",
  perm_topicos: "membros", perm_enquetes: "membros", perm_eventos: "moderadores", perm_responder: "membros",
  cover_url: null, background_url: null,
};

const PRIV = [
  { v: "publica", t: "Pública", d: "Qualquer pessoa vê e entra na hora." },
  { v: "moderada", t: "Moderada", d: "Todos veem; para participar, um moderador aprova." },
  { v: "privada", t: "Privada", d: "Só membros veem; a entrada precisa de aprovação." },
];

function Regra({ nome, rotulo, valor, todos }: { nome: string; rotulo: string; valor: string; todos?: boolean }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={nome}>{rotulo}</label>
      <select id={nome} name={nome} className="form-input" defaultValue={valor}>
        {todos && <option value="todos">Qualquer pessoa que possa ver</option>}
        <option value="membros">Membros</option>
        <option value="moderadores">Só moderadores e dono</option>
      </select>
    </div>
  );
}

export function ComunidadeForm({
  salvar,
  inicial,
  editando,
}: {
  salvar: (fd: FormData) => Promise<{ error: string | null }>;
  inicial?: Partial<Valores>;
  editando?: boolean;
}) {
  const v = { ...PADRAO, ...inicial };
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [capa, setCapa] = useState<File | null>(null);
  const [fundo, setFundo] = useState<File | null>(null);
  const [previa, setPrevia] = useState({ capa: v.cover_url, fundo: v.background_url });
  const [pendente, start] = useTransition();
  const router = useRouter();

  async function escolher(e: React.ChangeEvent<HTMLInputElement>, tipo: "capa" | "fundo") {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const pronta = await reduzirImagem(f, tipo === "capa" ? 800 : 1600);
      if (pronta.size > 3 * 1024 * 1024) throw new Error("Imagem grande demais (máx. 3 MB).");
      if (tipo === "capa") setCapa(pronta);
      else setFundo(pronta);
      setPrevia((p) => ({ ...p, [tipo]: URL.createObjectURL(pronta) }));
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Imagem inválida.");
    }
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.delete("cover_file");
    fd.delete("background_file");
    if (capa) fd.set("cover", capa);
    if (fundo) fd.set("background", fundo);
    setErro(null);
    setOk(false);
    start(async () => {
      const r = await salvar(fd);
      if (r?.error) return setErro(r.error);
      setOk(true);
      router.refresh();
    });
  }

  return (
    <form className="panel form-stack" onSubmit={enviar}>
      <fieldset>
        <legend className="section-label">Identidade</legend>
        <div className="form-group">
          <label className="form-label" htmlFor="c-nome">Nome</label>
          <input id="c-nome" name="name" className="form-input" defaultValue={v.name} required minLength={3} maxLength={80} />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="c-desc">Descrição</label>
          <textarea id="c-desc" name="description" className="form-input" rows={3} maxLength={2000} defaultValue={v.description} />
        </div>
        <div className="form-row">
          <label className="image-pick">
            <span className="form-label">Capa</span>
            <span className="image-pick-box square">
              {previa.capa ? <img src={previa.capa} alt="" /> : <span>+</span>}
            </span>
            <input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => escolher(e, "capa")} />
          </label>
          <label className="image-pick grow">
            <span className="form-label">Fundo</span>
            <span className="image-pick-box wide">
              {previa.fundo ? <img src={previa.fundo} alt="" /> : <span>+</span>}
            </span>
            <input type="file" name="background_file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => escolher(e, "fundo")} />
          </label>
        </div>
        {editando && v.background_url && (
          <label className="check-row"><input type="checkbox" name="remover_fundo" /> Remover imagem de fundo</label>
        )}
        <div className="form-row">
          <div className="form-group">
            <label className="form-label" htmlFor="c-cor">Cor da comunidade</label>
            <input id="c-cor" type="color" name="theme_color" defaultValue={v.theme_color} className="color-input" />
          </div>
          <label className="check-row">
            <input type="checkbox" name="is_adult" defaultChecked={v.is_adult} /> Conteúdo +18
          </label>
        </div>
        <p className="search-hint">
          +18 permite violência, terror e romance, mas <strong>não sexo explícito</strong> em texto ou imagem: use o
          “corte de cena”. Conteúdo explícito é apagado sem aviso, e donos e moderadores também respondem por ele.{" "}
          <a href="/termos#conteudo-explicito" target="_blank" rel="noopener">Ver regras</a>
        </p>
      </fieldset>

      <fieldset>
        <legend className="section-label">Quem pode entrar</legend>
        <div className="radio-cards">
          {PRIV.map((p) => (
            <label key={p.v} className="radio-card">
              <input type="radio" name="privacy" value={p.v} defaultChecked={v.privacy === p.v} />
              <span><strong>{p.t}</strong><small>{p.d}</small></span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="section-label">Permissões</legend>
        <div className="form-grid">
          <Regra nome="perm_topicos" rotulo="Criar tópicos" valor={v.perm_topicos} />
          <Regra nome="perm_enquetes" rotulo="Criar enquetes" valor={v.perm_enquetes} />
          <Regra nome="perm_eventos" rotulo="Criar eventos" valor={v.perm_eventos} />
          <Regra nome="perm_responder" rotulo="Responder tópicos" valor={v.perm_responder} todos />
        </div>
      </fieldset>

      <fieldset>
        <legend className="section-label">Regras da comunidade</legend>
        <EditorHTML name="rules" rotulo="Regras da comunidade" inicial={v.rules} placeholder="Ex.: respeite todo mundo, sem spam…" />
      </fieldset>

      {erro && <p className="auth-error" role="alert">{erro}</p>}
      {ok && editando && <p className="auth-success" role="status">Configurações salvas.</p>}

      <div className="edit-actions">
        <button className="btn btn-primary btn-inline" type="submit" disabled={pendente}>
          {pendente ? "Salvando…" : editando ? "Salvar configurações" : "Criar comunidade"}
        </button>
      </div>
    </form>
  );
}
