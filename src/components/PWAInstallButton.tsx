import { Download, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D9A73E]/50 bg-[#D9A73E]/10 px-4 py-2 text-xs font-semibold text-[#D9A73E] transition-colors hover:bg-[#D9A73E]/20 whitespace-nowrap"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span>Instalar App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#F5F4F0] transition-colors hover:border-[#D9A73E] hover:text-[#D9A73E] whitespace-nowrap"
        >
          <Smartphone className="h-4 w-4" aria-hidden="true" />
          <span>Instalar no iPhone</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowIOSGuide(false);
            }}
          >
            <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#141417] p-6">
              <div className="flex items-center justify-between">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-semibold text-[#F5F4F0]"
                >
                  Instalar G10 Story no iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fechar instruções"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[#A1A09A] hover:text-[#F5F4F0]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#B5B3AD]">
                1. Toque no botão <strong className="text-[#F5F4F0]">Compartilhar</strong> na barra inferior do Safari.
                <br />
                2. Role para baixo e toque em{' '}
                <strong className="text-[#F5F4F0]">
                  Adicionar à Tela de Início
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[42px] w-full rounded-lg bg-[#D9A73E] py-2 text-sm font-semibold text-[#0B0B0D]"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
