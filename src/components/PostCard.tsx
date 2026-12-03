"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Denunciar } from "@/components/Denunciar";
import { comentar, excluirComentario, excluirPost, reagir, repostar } from "@/app/(app)/inicio/actions";
import { safeImageUrl } from "@/lib/safe";
import { formatDate } from "@/lib/format";
import { Avatar } from "./Avatar";
import { ThumbsUpIcon, ThumbsDownIcon, FireIcon, MessageCircleIcon, RepostIcon } from "./Icons";

export type Autor = { id?: string; name: string; avatar_url: string | null };
export type FeedComment = { id: string; content: string; created_at: string; user_id: string; author: Autor | null };
export type FeedPost = {
  id: string;
  user_id: string;
  /** HTML já sanitizado no servidor. */
  html: string;
  image_url: string | null;
  created_at: string;
  author: Autor | null;
  reactions: { type: string; user_id: string }[];
  comments: FeedComment[];
  parent: { id: string; user_id: string; html: string; image_url: string | null; created_at: string; author: Autor | null } | null;
};

const BOTOES = [
  { tipo: "like", rotulo: "Curtir", Icone: ThumbsUpIcon },
  { tipo: "dislike", rotulo: "Não curtir", Icone: ThumbsDownIcon },
  { tipo: "fire", rotulo: "Fogo", Icone: FireIcon },
] as const;

function Conteudo({ html, image_url }: { html: string; image_url: string | null }) {
  const src = safeImageUrl(image_url);
  return (
    <>
      {html && <div className="message-body post-body" dangerouslySetInnerHTML={{ __html: html }} />}
      {src && <img src={src} className="post-image" alt="" loading="lazy" />}
    </>
  );
}

export function PostCard({ post, me }: { post: FeedPost; me: string }) {
  const router = useRouter();
  const [pendente, start] = useTransition();
  const [reacoes, setReacoes] = useState(post.reactions);
  const [abrirComentarios, setAbrirComentarios] = useState(false);
  const [texto, setTexto] = useState("");
  const [removido, setRemovido] = useState(false);

  // Mantém em sincronia quando o servidor manda dados novos.
  const [base, setBase] = useState(post.reactions);
  if (base !== post.reactions) {
    setBase(post.reactions);
    setReacoes(post.reactions);
  }

  if (removido) return null;

  const executar = (fn: () => Promise<{ error: string | null }>, depois?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.error) alert(r.error);
      else depois?.();
      router.refresh();
    });

  function alternar(tipo: string) {
    const tenho = reacoes.some((r) => r.type === tipo && r.user_id === me);
    const oposta = tipo === "like" ? "dislike" : tipo === "dislike" ? "like" : null;
    setReacoes((rs) =>
      tenho
        ? rs.filter((r) => !(r.type === tipo && r.user_id === me))
        : [...rs.filter((r) => !(r.user_id === me && r.type === oposta)), { type: tipo, user_id: me }]
    );
    executar(() => reagir(post.id, tipo));
  }

  const autor = post.author;
  const repost = post.parent;
  const nomeAutor = autor?.name ?? "Alguém";

  return (
    <article className="dash-post" aria-label={`Publicação de ${nomeAutor}`}>
      <header className="dash-post-header">
        <Link href={post.user_id === me ? "/perfil" : `/perfil/${post.user_id}`} className="post-author-link">
          <Avatar src={autor?.avatar_url} name={nomeAutor} size={42} />
          <span>
            <span className="message-author">{nomeAutor}</span>
            <span className="message-time">
              {repost ? "republicou · " : ""}
              <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
            </span>
          </span>
        </Link>
        {post.user_id === me && (
          <button
            type="button"
            className="icon-btn-quiet"
            aria-label="Excluir publicação"
            disabled={pendente}
            onClick={() => confirm("Excluir esta publicação?") && executar(() => excluirPost(post.id), () => setRemovido(true))}
          >
            ×
          </button>
        )}
        {post.user_id !== me && <Denunciar tipo="post" alvoId={post.id} />}
      </header>

      <div className="dash-post-content">
        {repost ? (
          <div className="embedded-post">
            <Link href={repost.user_id === me ? "/perfil" : `/perfil/${repost.user_id}`} className="embedded-post-header">
              <Avatar src={repost.author?.avatar_url} name={repost.author?.name} size={24} />
              <span>{repost.author?.name ?? "Alguém"}</span>
            </Link>
            <Conteudo html={repost.html} image_url={repost.image_url} />
          </div>
        ) : (
          <Conteudo html={post.html} image_url={post.image_url} />
        )}
      </div>

      <div className="post-actions">
        {BOTOES.map(({ tipo, rotulo, Icone }) => {
          const total = reacoes.filter((r) => r.type === tipo).length;
          const ativo = reacoes.some((r) => r.type === tipo && r.user_id === me);
          return (
            <button key={tipo} type="button" className={`post-action-btn ${ativo ? "active" : ""} ${tipo === "fire" && ativo ? "fire" : ""}`}
              aria-pressed={ativo} aria-label={`${rotulo} (${total})`} onClick={() => alternar(tipo)}>
              <Icone size={16} />
              <span className="count">{total}</span>
            </button>
          );
        })}
        <button type="button" className={`post-action-btn ${abrirComentarios ? "active" : ""}`} aria-expanded={abrirComentarios}
          aria-label={`Comentários (${post.comments.length})`} onClick={() => setAbrirComentarios((v) => !v)}>
          <MessageCircleIcon size={16} />
          <span className="count">{post.comments.length}</span>
        </button>
        {post.user_id !== me && !repost && (
          <button type="button" className="post-action-btn" aria-label="Republicar" disabled={pendente}
            onClick={() => executar(() => repostar(post.id))}>
            <RepostIcon size={16} />
          </button>
        )}
      </div>

      {abrirComentarios && (
        <div className="comment-section" style={{ display: "block" }}>
          {post.comments.map((c) => (
            <div className="comment-item" key={c.id}>
              <Avatar src={c.author?.avatar_url} name={c.author?.name} size={30} />
              <div className="comment-item-body">
                <div className="comment-item-author">
                  {c.author?.name ?? "Alguém"}
                  <span className="comment-time"> · {formatDate(c.created_at)}</span>
                </div>
                <div className="comment-item-content">{c.content}</div>
              </div>
              {c.user_id === me && (
                <button type="button" className="icon-btn-quiet" aria-label="Excluir comentário"
                  onClick={() => executar(() => excluirComentario(c.id))}>×</button>
              )}
              {c.user_id !== me && <Denunciar tipo="comentario" alvoId={c.id} texto="⚑" />}
            </div>
          ))}
          <form
            className="comment-input-area"
            onSubmit={(e) => {
              e.preventDefault();
              executar(() => comentar(post.id, texto), () => setTexto(""));
            }}
          >
            <input type="text" placeholder="Escreva um comentário…" value={texto} maxLength={1000}
              aria-label="Comentário" onChange={(e) => setTexto(e.target.value)} />
            <button type="submit" disabled={pendente || !texto.trim()}>Enviar</button>
          </form>
        </div>
      )}
    </article>
  );
}
