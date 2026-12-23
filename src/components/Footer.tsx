import { STORE_CONFIG } from '../data/defaultCatalog';
import type { AppTab } from '../types/store';

interface FooterProps {
  onSelectTab: (tab: AppTab) => void;
}

export function Footer({ onSelectTab }: FooterProps) {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0B0B0D]">
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center">
        <div className="flex items-center gap-3.5">
          <img
            src={STORE_CONFIG.logoImage}
            alt="G10 Story"
            referrerPolicy="no-referrer"
            className="h-9 w-auto shrink-0 object-contain"
          />
          <div>
            <p className="font-display text-base font-bold text-[#F5F4F0]">
              <span className="text-[#D9A73E]">G10</span> Story —{' '}
              {STORE_CONFIG.subtitle}
            </p>
            <p className="mt-0.5 text-xs text-[#8E8C86]">
              {STORE_CONFIG.addressLine}, {STORE_CONFIG.neighborhood} ·{' '}
              {STORE_CONFIG.tagline}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#A1A09A]">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="hover:text-[#F5F4F0]"
          >
            Início
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('catalogo')}
            className="hover:text-[#F5F4F0]"
          >
            Catálogo
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('sobre')}
            className="hover:text-[#F5F4F0]"
          >
            Sobre e Localização
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('pedidos')}
            className="hover:text-[#F5F4F0]"
          >
            Meus Pedidos
          </button>
          <a
            href={STORE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#D9A73E]"
          >
            Instagram
          </a>
        </div>
      </div>
    </footer>
  );
}
