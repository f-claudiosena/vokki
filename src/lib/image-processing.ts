"use client";

// Portado do index.html original: recorta/redimensiona a imagem no
// próprio navegador (canvas) antes de enviar — assim o arquivo que sobe
// pro Storage já sai leve, do jeito certo, igual sempre foi.

export function processAvatarImage(file: File, maxSize = 2 * 1024 * 1024): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file) return reject("Nenhum arquivo selecionado.");
    if (!file.type.startsWith("image/")) return reject("Envie um arquivo de imagem válido.");
    if (file.size > maxSize) return reject("O arquivo excede o limite de 2 MB.");
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        if (img.width !== img.height) return reject("A imagem deve ser quadrada (proporção 1:1).");
        const canvas = document.createElement("canvas");
        canvas.width = 196;
        canvas.height = 196;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, 196, 196);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject("Falha ao processar a imagem.")),
          "image/jpeg",
          0.9
        );
      };
      img.onerror = () => reject("Não foi possível ler a imagem.");
      img.src = e.target!.result as string;
    };
    reader.onerror = () => reject("Não foi possível ler o arquivo.");
    reader.readAsDataURL(file);
  });
}

export function processGalleryImage(file: File, maxSize = 3 * 1024 * 1024): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (!file) return reject("Nenhum arquivo selecionado.");
    if (!file.type.startsWith("image/")) return reject("Envie um arquivo de imagem válido.");
    if (file.size > maxSize) return reject("O arquivo excede o limite de 3 MB.");
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const size = Math.min(img.width, img.height, 600);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d")!;
        const offsetX = (img.width - size) / 2;
        const offsetY = (img.height - size) / 2;
        ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, size, size);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject("Falha ao processar a imagem.")),
          "image/jpeg",
          0.88
        );
      };
      img.onerror = () => reject("Não foi possível ler a imagem.");
      img.src = e.target!.result as string;
    };
    reader.onerror = () => reject("Não foi possível ler o arquivo.");
    reader.readAsDataURL(file);
  });
}

/**
 * Reduz a imagem para no máximo `lado` px no maior lado, sem cortar,
 * e converte para JPEG. GIFs passam direto (para manter a animação).
 */
export async function reduzirImagem(file: File, lado = 1600): Promise<File> {
  if (file.type === "image/gif") return file;
  if (!file.type.startsWith("image/")) throw new Error("Envie um arquivo de imagem válido.");
  const bitmap = await createImageBitmap(file);
  const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("Falha ao processar a imagem.");
  return new File([blob], "imagem.jpg", { type: "image/jpeg" });
}
