"use client";

import { useState } from "react";

type Block = {
  key: string;
  name: string;
  type: "item" | "personagem";
  existingImageUrl: string | null;
  file: File | null;
};

let keyCounter = 0;
function newKey() {
  keyCounter += 1;
  return `block-${Date.now()}-${keyCounter}`;
}

export function BlockList({
  initialBlocks,
}: {
  initialBlocks: { name: string; type: string; image_url: string | null }[];
}) {
  const [blocks, setBlocks] = useState<Block[]>(
    initialBlocks.map((b) => ({
      key: newKey(),
      name: b.name,
      type: b.type === "personagem" ? "personagem" : "item",
      existingImageUrl: b.image_url,
      file: null,
    }))
  );

  function addBlock() {
    setBlocks((prev) => [
      ...prev,
      { key: newKey(), name: "", type: "item", existingImageUrl: null, file: null },
    ]);
  }

  function removeBlock(key: string) {
    setBlocks((prev) => prev.filter((b) => b.key !== key));
  }

  function updateBlock(key: string, patch: Partial<Block>) {
    setBlocks((prev) => prev.map((b) => (b.key === key ? { ...b, ...patch } : b)));
  }

  return (
    <div>
      <div id="blocksContainer">
        {blocks.map((block) => (
          <div className="block-row" key={block.key}>
            <div className="block-row-top">
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                id={`file-${block.key}`}
                name="block_image"
                onChange={(e) => updateBlock(block.key, { file: e.target.files?.[0] || null })}
              />
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: "auto", padding: "0.4rem 0.75rem", fontSize: "0.78rem" }}
                onClick={() => document.getElementById(`file-${block.key}`)?.click()}
              >
                Imagem
              </button>
              <span className="block-img-name">
                {block.file ? block.file.name.slice(0, 10) + "..." : block.existingImageUrl ? "Imagem atual" : "Sem imagem"}
              </span>
              {/* Preserva a imagem já existente se nenhuma nova for escolhida. */}
              <input type="hidden" name="block_existing_image" value={block.existingImageUrl ?? ""} />
              <button
                type="button"
                className="remove-block-btn"
                aria-label="Remover bloco"
                onClick={() => removeBlock(block.key)}
              >
                ×
              </button>
            </div>
            <div className="block-row-bottom">
              <input
                type="text"
                name="block_name"
                className="form-input block-name"
                placeholder="Nome do item/ligação"
                style={{ padding: "0.55rem 0.7rem" }}
                value={block.name}
                onChange={(e) => updateBlock(block.key, { name: e.target.value })}
              />
              <select
                name="block_type"
                className="form-input block-type"
                style={{ width: "auto", padding: "0.55rem 0.7rem" }}
                value={block.type}
                onChange={(e) =>
                  updateBlock(block.key, { type: e.target.value === "personagem" ? "personagem" : "item" })
                }
              >
                <option value="item">Item</option>
                <option value="personagem">Personagem</option>
              </select>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-secondary"
        style={{ width: "auto", fontSize: "0.8rem", marginTop: "0.5rem" }}
        onClick={addBlock}
      >
        + Adicionar bloco
      </button>
    </div>
  );
}
