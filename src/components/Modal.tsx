"use client";

// Modal reutilizável — mesmo visual do .modal-overlay / .modal do
// index.html original.
import { type ReactNode } from "react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  wide?: boolean;
  children: ReactNode;
};

export function Modal({ open, onClose, title, wide, children }: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="modal-overlay show"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal ${wide ? "modal-wide" : ""}`}>
        <div className="modal-header">
          {title && <h3>{title}</h3>}
          <button className="modal-close" aria-label="Fechar" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}