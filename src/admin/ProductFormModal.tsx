import { Plus, Star, Trash2, Upload, X } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react';
import type { Category, Product } from '../types/store';
import { resolveAssetUrl } from '../utils/assetPath';
import { isSafeImageSrc, parsePriceBRL } from '../utils/githubApi';
import {
  compressProductPhoto,
  type PreparedUploadPhoto,
} from './imageCompression';

export interface ProductPhotoEntry {
  key: string;
  previewUrl: string;
  /** Existing path/URL if already published; undefined if newly uploaded */
  existingSrc?: string;
  /** Pending base64 payload to upload to GitHub public/uploads/ */
  pendingUpload?: PreparedUploadPhoto;
}

export interface ProductFormSubmitPayload {
  id?: string;
  sku?: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sizes: string[];
  featured: boolean;
  photos: ProductPhotoEntry[];
}

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  categories: Category[];
  busy: boolean;
  isGitHubMode: boolean;
  onClose: () => void;
  onSubmit: (payload: ProductFormSubmitPayload) => Promise<boolean>;
}

const PRESET_SIZES = [
  'PP',
  'P',
  'M',
  'G',
  'GG',
  'XG',
  '38',
  '40',
  '42',
  '44',
  '39',
  '41',
  '43',
  'Único',
];

export function ProductFormModal({
  open,
  editingProduct,
  categories,
  busy,
  isGitHubMode,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [description, setDescription] = useState('');
  const [sizes, setSizes] = useState<string[]>(['P', 'M', 'G', 'GG']);
  const [customSize, setCustomSize] = useState('');
  const [featured, setFeatured] = useState(false);
  const [photos, setPhotos] = useState<ProductPhotoEntry[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setUrlInput('');
    setCustomSize('');

    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPriceInput(editingProduct.price.toFixed(2).replace('.', ','));
      setDescription(editingProduct.description);
      setSizes(editingProduct.sizes);
      setFeatured(Boolean(editingProduct.featured));
      const rawImages = Array.from(
        new Set(
          (editingProduct.images && editingProduct.images.length > 0
            ? editingProduct.images
            : [editingProduct.image]
          )
            .map((src) => src.trim())
            .filter(Boolean),
        ),
      );
      setPhotos(
        rawImages.map((src, idx) => ({
          key: `existing-${idx}-${src}`,
          previewUrl: resolveAssetUrl(src),
          existingSrc: src,
        })),
      );
    } else {
      setName('');
      setCategory(categories[0]?.name ?? '');
      setPriceInput('');
      setDescription('');
      setSizes(['P', 'M', 'G', 'GG']);
      setFeatured(false);
      setPhotos([]);
    }
  }, [open, editingProduct, categories]);

  if (!open) return null;

  const toggleSize = (size: string) => {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  };

  const handleAddCustomSize = () => {
    const cleaned = customSize.trim().toUpperCase();
    if (!cleaned) return;
    if (!sizes.includes(cleaned)) {
      setSizes((prev) => [...prev, cleaned]);
    }
    setCustomSize('');
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setError(null);
    setPhotoBusy(true);
    try {
      const prepared: ProductPhotoEntry[] = [];
      for (const file of files) {
        const compressed = await compressProductPhoto(
          file,
          name || 'produto-g10',
        );
        prepared.push({
          key: compressed.id,
          previewUrl: compressed.previewUrl,
          pendingUpload: compressed,
        });
      }
      setPhotos((prev) => [...prev, ...prepared]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao processar uma das fotos selecionadas.',
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleAddUrlPhoto = () => {
    const cleaned = urlInput.trim();
    if (!cleaned) return;
    if (!isSafeImageSrc(cleaned)) {
      setError(
        'Informe um link seguro começando com https:// ou caminho relativo iniciando com /.',
      );
      return;
    }
    setError(null);
    setPhotos((prev) => [
      ...prev,
      {
        key: `url-${Date.now()}-${cleaned}`,
        previewUrl: resolveAssetUrl(cleaned),
        existingSrc: cleaned,
      },
    ]);
    setUrlInput('');
  };

  const setAsCover = (index: number) => {
    if (index <= 0 || index >= photos.length) return;
    setPhotos((prev) => {
      const target = prev[index];
      return [target, ...prev.filter((_, idx) => idx !== index)];
    });
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Informe o nome do produto.');
      return;
    }
    if (!category.trim()) {
      setError('Selecione uma categoria.');
      return;
    }
    const parsedPrice = parsePriceBRL(priceInput);
    if (parsedPrice === null) {
      setError('Informe um preço válido (ex: 129,90).');
      return;
    }
    if (sizes.length === 0) {
      setError('Selecione pelo menos um tamanho disponível.');
      return;
    }
    if (photos.length === 0) {
      setError('Adicione pelo menos uma foto do produto.');
      return;
    }

    const ok = await onSubmit({
      id: editingProduct?.id,
      sku: editingProduct?.sku,
      name: name.trim(),
      category: category.trim(),
      price: parsedPrice,
      description: description.trim(),
      sizes,
      featured,
      photos,
    });

    if (ok) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121215] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2
              id="product-form-title"
              className="font-display text-lg font-bold text-[#F5F4F0]"
            >
              {editingProduct ? 'Editar produto' : 'Novo produto'}
            </h2>
            <p className="text-xs text-[#A1A09A]">
              Preencha os dados da peça para atualizar o catálogo da loja.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Fechar formulário de produto"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-[#F5F4F0] hover:border-[#D9A73E] hover:text-[#D9A73E] disabled:opacity-40"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-5 overflow-y-auto px-6 py-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="prod-name"
                className="block text-xs font-medium text-[#D6D4CE]"
              >
                Nome do produto *
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Camiseta Oversized Preta Premium"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prod-category"
                className="block text-xs font-medium text-[#D6D4CE]"
              >
                Categoria *
              </label>
              <select
                id="prod-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 text-sm text-[#F5F4F0] focus:border-[#D9A73E] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prod-price"
                className="block text-xs font-medium text-[#D6D4CE]"
              >
                Preço (R$) *
              </label>
              <input
                id="prod-price"
                type="text"
                inputMode="decimal"
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                placeholder="Ex: 129,90"
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2 font-mono text-sm tabular-nums text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
              />
            </div>
          </div>

          {/* Sizes Selector */}
          <div>
            <span className="block text-xs font-medium text-[#D6D4CE]">
              Tamanhos disponíveis *
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_SIZES.map((sz) => {
                const active = sizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    aria-pressed={active}
                    className={`min-h-[36px] min-w-[40px] rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[#D9A73E] bg-[#D9A73E]/20 text-[#F5F4F0]'
                        : 'border-white/10 bg-[#18181D] text-[#A1A09A] hover:border-white/25'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
              {sizes
                .filter((sz) => !PRESET_SIZES.includes(sz))
                .map((custom) => (
                  <button
                    key={custom}
                    type="button"
                    onClick={() => toggleSize(custom)}
                    aria-pressed="true"
                    className="min-h-[36px] rounded-md border border-[#D9A73E] bg-[#D9A73E]/20 px-2.5 py-1 text-xs font-semibold text-[#F5F4F0]"
                  >
                    {custom} ×
                  </button>
                ))}
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSize();
                  }
                }}
                placeholder="Outro tamanho (ex: G1, 46)"
                className="min-h-[36px] flex-1 rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-1.5 text-xs text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomSize}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#F5F4F0] hover:bg-white/5"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Adicionar</span>
              </button>
            </div>
          </div>

          {/* Multi-Photo Uploader */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#D6D4CE]">
                Fotos do produto * (a primeira é a capa)
              </span>
              <span className="text-[11px] tabular-nums text-[#8E8C86]">
                {photos.length} {photos.length === 1 ? 'foto' : 'fotos'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#D9A73E]/50 bg-[#D9A73E]/10 px-4 py-2 text-xs font-semibold text-[#D9A73E] transition-colors hover:bg-[#D9A73E]/20">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>
                  {photoBusy ? 'Processando fotos...' : 'Enviar fotos do aparelho'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={photoBusy || busy}
                  onChange={handleFilesSelected}
                  className="sr-only"
                />
              </label>

              <div className="flex min-w-[220px] flex-1 gap-1.5">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Ou cole o link da imagem (https://...)"
                  className="min-h-[40px] flex-1 rounded-lg border border-white/10 bg-[#0B0B0D] px-3 py-1.5 text-xs text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddUrlPhoto}
                  className="min-h-[40px] rounded-lg border border-white/15 px-3 text-xs font-medium text-[#F5F4F0] hover:bg-white/5"
                >
                  Inserir
                </button>
              </div>
            </div>

            {photos.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.key}
                    className={`group relative overflow-hidden rounded-lg border bg-[#18181D] ${
                      idx === 0 ? 'border-[#D9A73E]' : 'border-white/10'
                    }`}
                  >
                    <img
                      src={photo.previewUrl}
                      alt={`Prévia ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-1 bg-[#0B0B0D]/90 px-2 py-1 text-[10px]">
                      {idx === 0 ? (
                        <span className="font-semibold text-[#D9A73E]">
                          Capa
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAsCover(idx)}
                          className="inline-flex items-center gap-0.5 text-[#A1A09A] hover:text-[#D9A73E]"
                        >
                          <Star className="h-3 w-3" aria-hidden="true" />
                          <span>Capa</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(idx)}
                        aria-label={`Remover foto ${idx + 1}`}
                        className="text-[#8E8C86] hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="prod-desc"
              className="block text-xs font-medium text-[#D6D4CE]"
            >
              Descrição (opcional)
            </label>
            <textarea
              id="prod-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes do tecido, modelagem, cores ou diferenciais da peça..."
              className="mt-1.5 w-full rounded-lg border border-white/10 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-[#F5F4F0] placeholder:text-[#666560] focus:border-[#D9A73E] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#D6D4CE]">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 bg-[#0B0B0D] accent-[#D9A73E]"
            />
            <span>Exibir primeiro na ordenação por Destaques</span>
          </label>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </p>
          )}

          {/* Footer Submit Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="min-h-[42px] rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#D6D4CE] hover:bg-white/5 disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={busy || photoBusy}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#D9A73E] px-5 py-2 text-sm font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952] disabled:opacity-50"
            >
              {busy
                ? 'Publicando...'
                : isGitHubMode
                  ? 'Salvar e Publicar no GitHub'
                  : 'Salvar produto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
