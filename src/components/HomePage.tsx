import { ArrowRight, MapPin, MessageCircle } from 'lucide-react';
import { STORE_CONFIG } from '../data/defaultCatalog';
import type { AppTab, Category } from '../types/store';
import { AnimatedStoreLogo } from './AnimatedStoreLogo';

interface HomePageProps {
  categories: Category[];
  storeWhatsapp: string;
  onNavigateTab: (tab: AppTab) => void;
  onOpenCategoryInCatalog: (categoryName: string) => void;
}

const SHOPPING_STEPS = [
  {
    index: '01',
    title: 'Explore os departamentos',
    description:
      'Acesse a aba Catálogo, filtre por categoria ou tamanho e veja todas as fotos de cada peça.',
  },
  {
    index: '02',
    title: 'Monte sua sacola',
    description:
      'Escolha os tamanhos ideais, adicione quantas peças quiser e informe seu endereço ou retirada na loja.',
  },
  {
    index: '03',
    title: 'Envie direto no WhatsApp',
    description:
      'Seu pedido chega pronto no nosso atendimento com fotos, tamanhos, valor total e endereço completo.',
  },
];

export function HomePage({
  categories,
  storeWhatsapp,
  onNavigateTab,
  onOpenCategoryInCatalog,
}: HomePageProps) {
  const directWhatsappUrl = `https://api.whatsapp.com/send?phone=${storeWhatsapp.replace(/\D/g, '')}&text=${encodeURIComponent('Olá, G10 Story! Vim pelo site da loja e gostaria de atendimento.')}`;

  return (
    <div id="inicio" className="bg-[#0B0B0D]">
      {/* Section 1: Pure Brand Editorial Hero with Animated Remastered Transparent Logo */}
      <section className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Editorial copy & direct routes into tabs */}
            <div className="order-2 flex flex-col justify-between lg:order-1 lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-[0.14em] text-[#D9A73E]">
                  {STORE_CONFIG.subtitle} · {STORE_CONFIG.neighborhood}
                </p>

                <h1
                  className="mt-4 font-display font-bold leading-[1.08] tracking-tight text-[#F5F4F0] text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.6rem)' }}
                >
                  {STORE_CONFIG.tagline}
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-[#A8A6A0] sm:text-lg">
                  Moda masculina, streetwear e acessórios selecionados no Centro.
                  Conheça a{' '}
                  <strong className="font-semibold text-[#F5F4F0]">
                    {STORE_CONFIG.name}
                  </strong>{' '}
                  e faça seu pedido com atendimento direto pelo WhatsApp.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('catalogo')}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#D9A73E] px-6 py-3 text-sm font-semibold text-[#0B0B0D] transition-colors duration-150 hover:bg-[#E7B952] whitespace-nowrap"
                  >
                    <span>Acessar Catálogo</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigateTab('sobre')}
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-[#F5F4F0] transition-colors duration-150 hover:border-[#D9A73E]/50 hover:text-[#D9A73E] whitespace-nowrap"
                  >
                    <MapPin
                      className="h-4 w-4 text-[#D9A73E]"
                      aria-hidden="true"
                    />
                    <span>Nossa Localização</span>
                  </button>

                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-[#F5F4F0] transition-colors duration-150 hover:border-[#25D366]/60 hover:text-[#6EE7A0] whitespace-nowrap"
                  >
                    <MessageCircle
                      className="h-4 w-4 text-[#25D366]"
                      aria-hidden="true"
                    />
                    <span>Falar no WhatsApp</span>
                  </a>
                </div>
              </div>

              {/* Clean store identity metrics — completely separated from catalog listings */}
              <div className="mt-10 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-6 sm:gap-6">
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold tabular-nums text-[#D9A73E] sm:text-2xl">
                    {categories.length}
                  </p>
                  <p className="mt-1 text-xs text-[#A1A09A]">
                    Departamentos
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold text-[#F5F4F0] sm:text-2xl">
                    Centro
                  </p>
                  <p className="mt-1 text-xs text-[#A1A09A]">
                    Av. Barão, 1921
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="font-display text-lg font-bold text-[#F5F4F0] sm:text-2xl">
                    WhatsApp
                  </p>
                  <p className="mt-1 text-xs text-[#A1A09A]">
                    Pedido direto
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Remastered Animated Transparent Store Logo */}
            <div className="order-1 flex items-center justify-center lg:order-2 lg:col-span-6">
              <div className="flex w-full items-center justify-center py-4 lg:py-8">
                <AnimatedStoreLogo />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Editorial Clothing Departments (links directly into Catálogo tab) */}
      <section className="border-b border-white/[0.08]">
        <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
                Departamentos
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F4F0] sm:text-3xl">
                Escolha por estilo na {STORE_CONFIG.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenCategoryInCatalog('Todos')}
              className="inline-flex min-h-[40px] items-center gap-1.5 self-start text-sm font-semibold text-[#D9A73E] transition-colors hover:text-[#E7B952] whitespace-nowrap sm:self-auto"
            >
              <span>Abrir catálogo completo</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category, idx) => (
              <button
                key={category.id}
                type="button"
                onClick={() => onOpenCategoryInCatalog(category.name)}
                className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#141417] p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#D9A73E]/50 hover:bg-[#17171B]"
              >
                <div>
                  <span className="font-mono text-xs tabular-nums text-[#8E8C86]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-2 font-display text-xl font-bold text-[#F5F4F0] transition-colors group-hover:text-[#D9A73E]">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="mt-2 text-sm leading-relaxed text-[#A1A09A]">
                      {category.description}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#D9A73E]">
                  <span>Ver departamento</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: How to Order — Understated 3-step Editorial Guide */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-16">
        <div className="max-w-xl">
          <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
            Atendimento Direto
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F4F0] sm:text-3xl">
            Simples de escolher, rápido de pedir
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-8 border-t border-white/[0.08] pt-8 md:grid-cols-3">
          {SHOPPING_STEPS.map((step) => (
            <div key={step.index} className="space-y-2.5">
              <p className="font-mono text-xs font-semibold text-[#D9A73E]">
                {step.index}.
              </p>
              <h3 className="font-display text-lg font-semibold text-[#F5F4F0]">
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#A1A09A]">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
