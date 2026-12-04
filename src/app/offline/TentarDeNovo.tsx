"use client";

export function TentarDeNovo() {
  return (
    <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
      Tentar de novo
    </button>
  );
}
