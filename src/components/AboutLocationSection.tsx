import {
  Clock,
  ExternalLink,
  Instagram,
  MapPin,
  MessageCircle,
  Navigation,
} from 'lucide-react';
import { STORE_CONFIG } from '../data/defaultCatalog';
import { PWAInstallButton } from './PWAInstallButton';

interface AboutLocationSectionProps {
  storeWhatsapp: string;
}

export function AboutLocationSection({
  storeWhatsapp,
}: AboutLocationSectionProps) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE_CONFIG.mapsQuery)}`;
  const directWhatsappUrl = `https://api.whatsapp.com/send?phone=${storeWhatsapp.replace(/\D/g, '')}&text=${encodeURIComponent('Olá, G10 Story! Vim pelo catálogo digital e gostaria de mais informações.')}`;

  return (
    <section id="sobre" className="bg-[#0B0B0D]">
      <div className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Store Story & Address */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
                Sobre a Loja & Localização
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F5F4F0]">
                Venha conhecer a {STORE_CONFIG.name}
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[#B5B3AD] sm:text-base">
                Referência em roupas masculinas, streetwear e acessórios no
                Centro. Trabalhamos com peças selecionadas, caimento impecável e
                atendimento direto para você montar seu estilo do seu jeito.
              </p>

              {/* Store Pillars — clean unboxed typography */}
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#D9A73E]">
                <span>Roupas e Acessórios</span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span>Qualidade e Estilo</span>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span>Tendências Exclusivas</span>
              </div>

              {/* Structured Location Details */}
              <dl className="mt-8 space-y-5 border-t border-white/[0.08] pt-6 text-sm">
                <div className="flex gap-3.5">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#D9A73E]"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="font-semibold text-[#F5F4F0]">
                      {STORE_CONFIG.addressLine} — {STORE_CONFIG.neighborhood}
                    </dt>
                    <dd className="mt-0.5 text-[#A1A09A]">
                      Ponto de referência: {STORE_CONFIG.landmark}
                    </dd>
                  </div>
                </div>

                <div className="flex gap-3.5">
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#D9A73E]"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="font-semibold text-[#F5F4F0]">
                      Horário de Funcionamento
                    </dt>
                    <dd className="mt-0.5 text-[#A1A09A]">
                      {STORE_CONFIG.hours}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Direct Action Links + PWA Install */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D9A73E] px-4 py-2 text-xs font-semibold text-[#0B0B0D] transition-colors hover:bg-[#E7B952] whitespace-nowrap"
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                <span>Abrir no Mapa</span>
              </a>

              <a
                href={directWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#F5F4F0] transition-colors hover:border-[#25D366]/60 hover:text-[#6EE7A0] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp {STORE_CONFIG.whatsappDisplay}</span>
              </a>

              <a
                href={STORE_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#F5F4F0] transition-colors hover:border-[#D9A73E]/60 hover:text-[#D9A73E] whitespace-nowrap"
              >
                <Instagram className="h-4 w-4" aria-hidden="true" />
                <span>{STORE_CONFIG.instagramHandle}</span>
                <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>

              <PWAInstallButton />
            </div>
          </div>

          {/* Right: Crisp Architectural Reference Map */}
          <div className="lg:col-span-6">
            <div className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#141417] p-6">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-4">
                <div>
                  <p className="font-display text-base font-semibold text-[#F5F4F0]">
                    Mapa de Referência — Centro
                  </p>
                  <p className="mt-0.5 text-xs text-[#8E8C86]">
                    {STORE_CONFIG.addressLine} — {STORE_CONFIG.neighborhood}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#D9A73E]">
                  Nº 1921
                </span>
              </div>

              <div className="my-5 flex-1">
                <svg
                  viewBox="0 0 560 320"
                  role="img"
                  aria-label="Mapa ilustrativo da Avenida Barão do Rio Branco número 1921, indicando a loja G10 Story próxima ao Posto Smart e ao lado da Dragon Tattoo"
                  className="h-full w-full rounded-lg border border-white/[0.06] bg-[#1A1A1E]"
                >
                  {/* City block grid */}
                  <rect x="20" y="20" width="145" height="95" rx="6" fill="#212127" />
                  <rect x="195" y="20" width="155" height="95" rx="6" fill="#212127" />
                  <rect x="380" y="20" width="160" height="95" rx="6" fill="#212127" />
                  <rect x="20" y="195" width="145" height="105" rx="6" fill="#212127" />
                  <rect x="195" y="195" width="155" height="105" rx="6" fill="#212127" />
                  <rect x="380" y="195" width="160" height="105" rx="6" fill="#212127" />

                  {/* Cross streets */}
                  <line x1="180" y1="0" x2="180" y2="320" stroke="#2D2D34" strokeWidth="18" />
                  <line x1="365" y1="0" x2="365" y2="320" stroke="#2D2D34" strokeWidth="18" />

                  {/* Main Avenue: Av. Barão do Rio Branco */}
                  <line x1="0" y1="155" x2="560" y2="155" stroke="#36363E" strokeWidth="36" />
                  <line
                    x1="0"
                    y1="155"
                    x2="560"
                    y2="155"
                    stroke="#D9A73E"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                    strokeDasharray="10 10"
                  />

                  {/* Avenue Label */}
                  <text
                    x="280"
                    y="159"
                    textAnchor="middle"
                    fill="#F5F4F0"
                    fontSize="11"
                    fontWeight="700"
                    letterSpacing="1.6"
                  >
                    AV. BARÃO DO RIO BRANCO
                  </text>

                  {/* Landmark 1: Posto Smart */}
                  <circle cx="105" cy="112" r="14" fill="#2A261A" stroke="#D9A73E" strokeWidth="2" />
                  <text x="105" y="116" textAnchor="middle" fill="#D9A73E" fontSize="11" fontWeight="700">
                    P
                  </text>
                  <text x="105" y="88" textAnchor="middle" fill="#C7C5BF" fontSize="11" fontWeight="600">
                    Posto Smart
                  </text>

                  {/* Landmark 2: Dragon Tattoo (right beside G10 Story) */}
                  <circle cx="432" cy="108" r="13" fill="#26262C" stroke="#A1A09A" strokeWidth="1.5" />
                  <text x="432" y="112" textAnchor="middle" fill="#D6D4CE" fontSize="9.5" fontWeight="700">
                    DT
                  </text>
                  <text x="432" y="86" textAnchor="middle" fill="#C7C5BF" fontSize="11" fontWeight="600">
                    Dragon Tattoo
                  </text>

                  {/* Connecting dotted route line */}
                  <path
                    d="M 122 112 Q 210 132 292 110"
                    fill="none"
                    stroke="#D9A73E"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    strokeOpacity="0.8"
                  />

                  {/* Main Pin: G10 Story */}
                  <circle cx="312" cy="108" r="24" fill="#D9A73E" fillOpacity="0.16" />
                  <circle cx="312" cy="108" r="16" fill="#D9A73E" />
                  <text
                    x="312"
                    y="112"
                    textAnchor="middle"
                    fill="#0B0B0D"
                    fontSize="11"
                    fontWeight="800"
                  >
                    G10
                  </text>
                  <rect x="228" y="34" width="168" height="40" rx="6" fill="#0B0B0D" stroke="#D9A73E" strokeWidth="1.2" />
                  <text x="312" y="51" textAnchor="middle" fill="#F5F4F0" fontSize="11" fontWeight="700">
                    G10 Story — Nº 1921
                  </text>
                  <text x="312" y="66" textAnchor="middle" fill="#D9A73E" fontSize="10" letterSpacing="0.4">
                    Roupas e Acessórios
                  </text>
                </svg>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A09A]">
                <span>{STORE_CONFIG.landmark}</span>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#D9A73E] hover:underline"
                >
                  Traçar rota GPS →
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Storefront Visual Showcase */}
        <div className="mt-12 grid grid-cols-1 items-center gap-8 rounded-xl border border-white/[0.08] bg-[#141417] p-6 lg:grid-cols-12 lg:p-8">
          <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0B0B0D] lg:col-span-5">
            <img
              src={STORE_CONFIG.storefrontImage}
              alt="Fachada oficial da loja G10 Story na Avenida Barão do Rio Branco, 1921"
              referrerPolicy="no-referrer"
              className="aspect-square w-full object-cover object-top"
            />
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.12em] text-[#D9A73E]">
              Atendimento Presencial e Online
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F5F4F0]">
              {STORE_CONFIG.tagline}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#B5B3AD] sm:text-base">
              Visite nossa loja física no coração do Centro para provar as peças
              pessoalmente ou faça sua escolha pelo catálogo digital e receba no
              endereço informado via WhatsApp.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-[#F5F4F0]">
                  Endereço Completo
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A09A]">
                  {STORE_CONFIG.addressLine}, {STORE_CONFIG.neighborhood}
                  <br />
                  {STORE_CONFIG.landmark}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#F5F4F0]">
                  Canais Diretos
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#A1A09A]">
                  WhatsApp: {STORE_CONFIG.whatsappDisplay}
                  <br />
                  Instagram: {STORE_CONFIG.instagramHandle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
