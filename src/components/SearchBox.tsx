"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buscar, type ResultadoBusca } from "@/app/(app)/busca-actions";
import { SearchIcon } from "@/components/Icons";
import { Avatar } from "@/components/Avatar";

/** Busca de pessoas e comunidades, com espera de 300 ms entre teclas (debounce). */
export function SearchBox() {
  const [termo, setTermo] = useState("");
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const [carregando, setCarregando] = useState(false);
  const ultimo = useRef(0);

  useEffect(() => {
    const t = termo.trim();
    if (t.length < 2) {
      setResultado(null);
      return;
    }
    const id = ++ultimo.current;
    setCarregando(true);
    const timer = setTimeout(async () => {
      const r = await buscar(t);
      if (id === ultimo.current) {
        setResultado(r);
        setCarregando(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [termo]);

  const limpar = () => {
    setTermo("");
    setResultado(null);
  };

  return (
    <div className="search-panel" role="search">
      <label className="search-field">
        <SearchIcon size={16} />
        <input
          className="search-input"
          type="search"
          placeholder="Buscar pessoas ou comunidades"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          aria-label="Buscar pessoas ou comunidades"
        />
      </label>
      {carregando && <p className="search-hint">Buscando…</p>}
      {resultado && !carregando && (
        <div className="search-results">
          {resultado.pessoas.length === 0 && resultado.comunidades.length === 0 && (
            <p className="search-hint">Nada encontrado.</p>
          )}
          {resultado.pessoas.map((p) => (
            <Link key={p.id} href={`/perfil/${p.id}`} className="search-result-item" onClick={limpar}>
              <Avatar name={p.name} src={p.avatar_url} size={28} />
              <span className="search-result-name">{p.name}</span>
            </Link>
          ))}
          {resultado.comunidades.map((c) => (
            <Link key={c.id} href={`/comunidades/${c.id}`} className="search-result-item" onClick={limpar}>
              <Avatar name={c.name} src={c.cover_url} size={28} shape="square" />
              <span className="search-result-name">{c.name}</span>
              <span className="search-result-tag">comunidade</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
