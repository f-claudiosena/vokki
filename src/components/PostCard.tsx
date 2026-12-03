"use client";

// PostCard — feed do dashboard (Início). Portado do renderPostHTML()
// do index.html original, agora como componente React com estado.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { sanitizeHTML } from "@/lib/sanitize";
import { formatDate } from "@/lib/format";
import { Avatar } from "./Avatar";
import {
  ThumbsUpIcon,
  ThumbsDownIcon,
  FireIcon,
  MessageCircleIcon,
  RepostIcon,
} from "./Icons";

type Author = { name: string | null; avatar_url: string | null };
type Comment = {
  id: string;
  content: string;
  user_id: string;
  author: Author | Author[];
};
type Reaction = { type: string; user_id: string };
type Post = {
  id: string;
  user_id: string;
  content: string | null;
  image_url: string | null;
  created_at: string;
  author: Author | Author[];
  reactions: Reaction[];
  comments: Comment[];
  parent_post?: Post | Post[] | null;
};

function unwrap<T>(v: T | T[] | null | undefined): T | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

export function PostCard({
  post,
  currentUserId,
  currentUserName,
  currentUserAvatar,
}: {
  post: Post;
  currentUserId: string;
  currentUserName: string;
  currentUserAvatar: string | null;
}) {
  const router = useRouter();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);

  const author = unwrap(post.author);
  const authorName = author?.name || (post.user_id === currentUserId ? currentUserName : "Anônimo");
  const authorAvatar = author?.avatar_url || (post.user_id === currentUserId ? currentUserAvatar : null);

  const likes = post.reactions?.filter((r) => r.type === "like").length ?? 0;
  const dislikes = post.reactions?.filter((r) => r.type === "dislike").length ?? 0;
  const fires = post.reactions?.filter((r) => r.type === "fire").length ?? 0;
  const userLiked = post.reactions?.some((r) => r.type === "like" && r.user_id === currentUserId) ?? false;
  const userDisliked = post.reactions?.some((r) => r.type === "dislike" && r.user_id === currentUserId) ?? false;
  const userFired = post.reactions?.some((r) => r.type === "fire" && r.user_id === currentUserId) ?? false;

  const parent = unwrap(post.parent_post);

  async function toggleReaction(type: string) {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    const { data: existing } = await supabase
      .from("reactions")
      .select("*")
      .eq("post_id", post.id)
      .eq("user_id", currentUserId)
      .eq("type", type)
      .maybeSingle();
    if (existing) {
      await supabase.from("reactions").delete().eq("id", existing.id);
    } else {
      await supabase.from("reactions").insert([{ post_id: post.id, user_id: currentUserId, type }]);
    }
    setBusy(false);
    router.refresh();
  }

  async function repost() {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("posts").insert([{ user_id: currentUserId, content: "", parent_post_id: post.id }]);
    setBusy(false);
    router.refresh();
  }

  async function deletePost() {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("posts").delete().eq("id", post.id);
    setBusy(false);
    router.refresh();
  }

  async function addComment() {
    const content = commentText.trim();
    if (!content || busy) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("comments").insert([{ post_id: post.id, user_id: currentUserId, content }]);
    setCommentText("");
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="dash-post">
      <div className="dash-post-header">
        <Avatar src={authorAvatar} name={authorName} size={42} />
        <div style={{ flex: 1 }}>
          <div className="message-author">{authorName}</div>
          <div className="message-time">{formatDate(post.created_at)}</div>
        </div>
        {post.user_id === currentUserId && (
          <button
            className="gallery-card-delete"
            style={{ position: "relative", opacity: 1, border: "none" }}
            onClick={deletePost}
            aria-label="Excluir post"
          >
            ×
          </button>
        )}
      </div>

      <div className="dash-post-content">
        {parent && parent.id ? (
          <div className="embedded-post">
            <div className="embedded-post-header">
              <Avatar
                src={unwrap(parent.author)?.avatar_url}
                name={unwrap(parent.author)?.name}
                size={24}
              />
              <span>{unwrap(parent.author)?.name || "Anônimo"}</span>
            </div>
            <div
              className="message-body"
              style={{ paddingLeft: 0, marginBottom: "0.5rem" }}
              dangerouslySetInnerHTML={{ __html: sanitizeHTML(parent.content) }}
            />
            {parent.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={parent.image_url}
                className="post-image"
                style={{ maxWidth: "100%", borderRadius: "0.4rem", marginTop: "0.5rem" }}
                alt=""
              />
            )}
          </div>
        ) : (
          <>
            {post.content && (
              <div
                className="message-body"
                style={{ paddingLeft: 0 }}
                dangerouslySetInnerHTML={{ __html: sanitizeHTML(post.content) }}
              />
            )}
            {post.image_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.image_url}
                className="post-image"
                style={{ maxWidth: "100%", borderRadius: "0.4rem", marginTop: "0.5rem" }}
                alt=""
              />
            )}
          </>
        )}
      </div>

      <div className="post-actions">
        <button
          className={`post-action-btn ${userLiked ? "active" : ""}`}
          onClick={() => toggleReaction("like")}
        >
          <ThumbsUpIcon size={16} />
          <span className="count">{likes}</span>
        </button>
        <button
          className={`post-action-btn ${userDisliked ? "active" : ""}`}
          onClick={() => toggleReaction("dislike")}
        >
          <ThumbsDownIcon size={16} />
          <span className="count">{dislikes}</span>
        </button>
        <button
          className={`post-action-btn ${userFired ? "active" : ""}`}
          style={userFired ? { color: "#e76f51" } : undefined}
          onClick={() => toggleReaction("fire")}
        >
          <FireIcon size={16} />
          <span className="count">{fires}</span>
        </button>
        <button className="post-action-btn" onClick={() => setShowComments((s) => !s)}>
          <MessageCircleIcon size={16} />
        </button>
        <button className="post-action-btn" onClick={repost}>
          <RepostIcon size={16} />
        </button>
      </div>

      {showComments && (
        <div className="comment-section" style={{ display: "block" }}>
          {(post.comments ?? []).map((c) => {
            const cAuthor = unwrap(c.author);
            const cName = cAuthor?.name || (c.user_id === currentUserId ? currentUserName : "Anônimo");
            const cAvatar = cAuthor?.avatar_url || (c.user_id === currentUserId ? currentUserAvatar : null);
            return (
              <div className="comment-item" key={c.id}>
                <div className="comment-item-avatar">
                  {cAvatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cAvatar} alt="" />
                  ) : (
                    <div className="ph">{cName.charAt(0).toUpperCase()}</div>
                  )}
                </div>
                <div className="comment-item-body">
                  <div className="comment-item-author">{cName}</div>
                  <div
                    className="comment-item-content"
                    dangerouslySetInnerHTML={{ __html: sanitizeHTML(c.content) }}
                  />
                </div>
              </div>
            );
          })}
          <div className="comment-input-area">
            <input
              type="text"
              placeholder="Escreva um comentário..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addComment();
              }}
            />
            <button onClick={addComment}>Enviar</button>
          </div>
        </div>
      )}
    </div>
  );
}