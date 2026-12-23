import { Shirt } from 'lucide-react';
import { useState } from 'react';
import type { Product } from '../types/store';
import {
  formatCurrencyBRL,
  getAvailableSizes,
  getProductImages,
} from '../utils/catalogLogic';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const [secondaryError, setSecondaryError] = useState(false);
  const sizes = getAvailableSizes(product);
  const images = getProductImages(product);
  const primaryImage = images[0] ?? '';
  const secondaryImage = images.length > 1 ? images[1] : null;

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      aria-label={`Ver detalhes de ${product.name}, ${formatCurrencyBRL(product.price)}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#141417] text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D9A73E]/50"
    >
      {/* Uniform 4:3 Studio Image Frame with optional second-photo hover reveal */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1A1A1F]">
        {!imageError && primaryImage ? (
          <>
            <img
              src={primaryImage}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className={`h-full w-full object-cover transition-all duration-300 group-hover:scale-[1.03] ${
                secondaryImage && !secondaryError
                  ? 'group-hover:opacity-0'
                  : ''
              }`}
            />
            {secondaryImage && !secondaryError && (
              <img
                src={secondaryImage}
                alt=""
                aria-hidden="true"
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setSecondaryError(true)}
                className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-300 group-hover:scale-[1.03] group-hover:opacity-100"
              />
            )}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1C1C21] to-[#111114] p-6 text-center">
            <Shirt className="h-10 w-10 text-[#D9A73E]/60" aria-hidden="true" />
            <span className="mt-2 text-xs text-[#A1A09A]">{product.name}</span>
          </div>
        )}
      </div>

      {/* Uniform Clean Metadata — Zero Pills, Zero Stock Counters */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#A1A09A]">
            <span className="truncate">{product.category}</span>
            {images.length > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#8E8C86]">
                  {images.length} fotos
                </span>
              </>
            )}
          </div>

          <h3 className="mt-2 font-display text-base font-semibold leading-snug text-[#F5F4F0] transition-colors group-hover:text-[#D9A73E]">
            {product.name}
          </h3>
        </div>

        <div className="mt-4 flex items-end justify-between gap-4 border-t border-white/[0.06] pt-3.5">
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-[#F5F4F0]">
              {formatCurrencyBRL(product.price)}
            </p>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              {sizes.length > 0 ? `Tam: ${sizes.join(' · ')}` : 'Tamanho único'}
            </p>
          </div>
          <span className="whitespace-nowrap text-xs font-semibold text-[#D9A73E] transition-transform duration-150 group-hover:translate-x-0.5">
            Ver opções →
          </span>
        </div>
      </div>
    </button>
  );
}
