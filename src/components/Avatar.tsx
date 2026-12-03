import { safeImageUrl } from "@/lib/sanitize";

// Avatar reutilizável: foto (só URLs https) ou a inicial do nome em Cormorant Garamond.

type AvatarProps = {
  src?: string | null;
  name?: string | null;
  size?: number;
  shape?: "circle" | "square";
  className?: string;
  style?: React.CSSProperties;
};

export function Avatar({ src, name, size = 42, shape = "circle", className, style }: AvatarProps) {
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  const url = safeImageUrl(src);
  return (
    <span
      className={`message-avatar ${shape === "square" ? "square" : ""} ${className ?? ""}`}
      style={{ width: size, height: size, fontSize: size * 0.42, ...style }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name ? `Foto de ${name}` : ""} loading="lazy" />
      ) : (
        <span className="message-avatar-placeholder" aria-hidden="true">{initial}</span>
      )}
    </span>
  );
}
