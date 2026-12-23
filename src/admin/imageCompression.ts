import { slugifyText } from '../utils/githubApi';

export interface PreparedUploadPhoto {
  id: string;
  /** Preview src for immediate rendering inside the form (object URL or data URL) */
  previewUrl: string;
  /** Pure base64 payload (no data: prefix) ready for GitHub Contents API */
  base64Content: string;
  /** Safe filename to store inside public/uploads/ */
  filename: string;
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_DIMENSION = 1200;
const JPEG_QUALITY = 0.84;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () =>
      reject(new Error('Não foi possível ler o arquivo de imagem.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Formato de imagem não suportado pelo navegador.'));
    img.src = src;
  });
}

/**
 * Validates and compresses a browser File into a crisp JPEG ready for GitHub commit.
 */
export async function compressProductPhoto(
  file: File,
  productNameHint: string,
): Promise<PreparedUploadPhoto> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`"${file.name}" não é um arquivo de imagem válido.`);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `"${file.name}" ultrapassa o limite de 8 MB. Escolha uma foto menor.`,
    );
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível processar a imagem neste dispositivo.');
  }

  ctx.fillStyle = '#18181D';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const compressedDataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const base64Content = compressedDataUrl.split(',')[1] ?? '';

  const slug = slugifyText(productNameHint || file.name.replace(/\.[^.]+$/, ''));
  const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const filename = `${slug}-${stamp}.jpg`;

  return {
    id: `pending-${stamp}`,
    previewUrl: compressedDataUrl,
    base64Content,
    filename,
  };
}
