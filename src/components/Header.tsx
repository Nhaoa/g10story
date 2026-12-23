import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { STORE_CONFIG } from '../data/defaultCatalog';
import type { AppTab } from '../types/store';

interface HeaderProps {
  activeTab: AppTab;
  cartCount: number;
  orderCount: number;
  onSelectTab: (tab: AppTab) => void;
  onOpenCart: () => void;
}

const NAV_TABS: Array<{ id: AppTab; label: string }> = [
  { id: 'home', label: 'Início' },
  { id: 'catalogo', label: 'Catálogo' },
  { id: 'sobre', label: 'Sobre' },
  { id: 'pedidos', label: 'Pedidos' },
];

export function Header({
  activeTab,
  cartCount,
  orderCount,
  onSelectTab,
  onOpenCart,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleTabClick = (tab: AppTab) => {
    setMobileMenuOpen(false);
    onSelectTab(tab);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0B0B0D]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line brand mark with remastered transparent logo */}
        <button
          type="button"
          onClick={() => handleTabClick('home')}
          aria-label="Ir para a página inicial da G10 Story"
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#F5F4F0] whitespace-nowrap shrink-0"
        >
          <img
            src={STORE_CONFIG.logoImage}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-8 w-auto object-contain"
          />
          <span>
            <span className="text-[#D9A73E]">G10</span> Story
          </span>
        </button>

        {/* Zone 2: 4 concise single-line tab buttons */}
        <nav
          aria-label="Navegação principal"
          role="tablist"
          className="hidden items-center gap-7 text-sm font-medium md:flex"
        >
          {NAV_TABS.map(({ id, label }) => {
            const isActive = activeTab === id;
            const displayLabel =
              id === 'pedidos' && orderCount > 0
                ? `${label} (${orderCount})`
                : label;

            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabClick(id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'font-semibold text-[#F5F4F0] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#D9A73E]'
                    : 'text-[#A1A09A] hover:text-[#F5F4F0]'
                }`}
              >
                {displayLabel}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Sacola) + Mobile menu toggle */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={
              cartCount > 0
                ? `Abrir sacola com ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`
                : 'Abrir sacola de compras'
            }
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#D9A73E] px-4 py-2 text-sm font-semibold text-[#0B0B0D] transition-colors duration-150 hover:bg-[#E7B952]"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">
              Sacola{cartCount > 0 ? ` (${cartCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#F5F4F0] transition-colors hover:bg-white/5 md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Navegação móvel"
          className="border-t border-white/[0.08] bg-[#111114] px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-2 text-base font-medium">
            {NAV_TABS.map(({ id, label }) => {
              const isActive = activeTab === id;
              const displayLabel =
                id === 'pedidos' && orderCount > 0
                  ? `${label} (${orderCount})`
                  : label;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabClick(id)}
                  className={`rounded-lg px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-[#D9A73E]/15 font-semibold text-[#D9A73E]'
                      : 'text-[#D6D4CE] hover:bg-white/5 hover:text-[#F5F4F0]'
                  }`}
                >
                  {displayLabel}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
