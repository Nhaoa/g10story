import { RotateCcw } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { resolveAssetUrl } from '../utils/assetPath';

interface AnimatedStoreLogoProps {
  showReplayControl?: boolean;
  className?: string;
}

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export function AnimatedStoreLogo({
  showReplayControl = true,
  className = '',
}: AnimatedStoreLogoProps) {
  const prefersReducedMotion = useReducedMotion();
  const [replayKey, setReplayKey] = useState(0);

  const instant = Boolean(prefersReducedMotion);

  const layerMotion = (
    initial: { opacity: number; x?: number; y?: number; scale?: number },
    delay: number,
    duration = 0.55,
  ) =>
    instant
      ? { initial: false as const, animate: { opacity: 1, x: 0, y: 0, scale: 1 } }
      : {
          initial,
          animate: { opacity: 1, x: 0, y: 0, scale: 1 },
          transition: { duration, delay, ease: EASE_OUT_EXPO },
        };

  return (
    <div className={`flex w-full flex-col items-center ${className}`}>
      <div
        key={replayKey}
        data-testid="animated-store-logo"
        aria-label="Logotipo oficial da loja G10 Story com letras douradas G10, ilustração de lobo e assinatura Story"
        role="img"
        className="relative aspect-[1050/706] w-full max-w-[340px] overflow-hidden select-none sm:max-w-[460px] lg:max-w-[540px]"
      >
        {/* Subtle atmospheric gold radial backlight behind the transparent emblem */}
        <motion.div
          aria-hidden="true"
          initial={instant ? false : { opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={instant ? { duration: 0 } : { duration: 1.1, delay: 0.15, ease: EASE_OUT_EXPO }}
          className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(217,167,62,0.16)_0%,rgba(217,167,62,0.04)_48%,transparent_72%)] blur-2xl"
        />

        {/* Element 1: Gold Letter G */}
        <motion.img
          src={resolveAssetUrl('/assets/logo/g10-layer-g.png')}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          {...layerMotion({ opacity: 0, x: -26, y: 12, scale: 0.92 }, 0.08, 0.52)}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.6)]"
        />

        {/* Element 2: Gold Number 1 */}
        <motion.img
          src={resolveAssetUrl('/assets/logo/g10-layer-1.png')}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          {...layerMotion({ opacity: 0, y: -30, scale: 0.94 }, 0.28, 0.5)}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.6)]"
        />

        {/* Element 3: Gold Number 0 */}
        <motion.img
          src={resolveAssetUrl('/assets/logo/g10-layer-0.png')}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          {...layerMotion({ opacity: 0, x: 22, y: 14, scale: 0.92 }, 0.48, 0.52)}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.6)]"
        />

        {/* Element 4: Wolf Emblem */}
        <motion.img
          src={resolveAssetUrl('/assets/logo/g10-layer-wolf.png')}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          {...layerMotion({ opacity: 0, x: -26, scale: 0.9 }, 0.74, 0.6)}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full object-contain drop-shadow-[0_14px_30px_rgba(0,0,0,0.75)]"
        />

        {/* Element 5: Script Story Wordmark (Foreground) */}
        <motion.img
          src={resolveAssetUrl('/assets/logo/g10-layer-story.png')}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          {...layerMotion({ opacity: 0, y: 28, scale: 0.9 }, 1.04, 0.58)}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)]"
        />

        {/* Subtle metallic gold highlight sweep after all 5 elements lock into place */}
        {!instant && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, x: '-65%' }}
            animate={{ opacity: [0, 0.45, 0], x: '125%' }}
            transition={{ duration: 0.95, delay: 1.5, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-y-6 left-0 z-30 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-[#F6DC8C]/40 to-transparent mix-blend-screen"
          />
        )}
      </div>

      {showReplayControl && !instant && (
        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="mt-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#8E8C86] transition-colors hover:bg-white/[0.04] hover:text-[#D9A73E]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Rever animação</span>
        </button>
      )}
    </div>
  );
}
