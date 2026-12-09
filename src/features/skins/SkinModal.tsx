import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '@/components/ui/Modal';
import { EASE_CINEMATIC } from '@/components/motion/tokens';
import { championPath } from '@/lib/champions';
import { splashArt } from '@/lib/ddragon';
import { getTheme } from '@/lib/skins';
import type { SkinEntry } from '@/types/skin';

/** Shared look for the viewer's action chips ("… 테마 보기", "… 상세 보기"). */
const CHIP =
  'rounded-sm border border-primary/40 bg-primary/5 px-2.5 py-1 text-caption text-primary transition-colors hover:border-primary hover:bg-primary/15';

interface SkinModalProps {
  /** The currently filtered list; ← / → move through it. */
  skins: SkinEntry[];
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onSelectTheme: (themeId: number) => void;
}

/**
 * Full splash-art viewer. Closes on the close button, a click outside, or Esc
 * (handled by the shared Modal). Arrow keys / buttons step through the current results.
 */
export function SkinModal({ skins, index, onIndexChange, onClose, onSelectTheme }: SkinModalProps) {
  const skin = index == null ? undefined : skins[index];
  const total = skins.length;
  // Touch swipe on the art: left = next, right = previous.
  const touchX = useRef<number | null>(null);

  const go = (delta: number) => {
    if (index == null || total < 2) return;
    onIndexChange((index + delta + total) % total);
  };

  // ← / → keys while the viewer is open.
  useEffect(() => {
    if (index == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Preload neighbours so stepping feels instant.
  useEffect(() => {
    if (index == null || total < 2) return;
    for (const d of [1, -1]) {
      const s = skins[(index + d + total) % total];
      if (s) new Image().src = splashArt(s.championId, s.num);
    }
  }, [index, skins, total]);

  return (
    <Modal
      open={Boolean(skin)}
      onClose={onClose}
      title={skin?.name ?? '스킨'}
      hideTitle
      size="full"
      // On larger screens the art height is capped (below); cap the width to the same
      // 1215:717 ratio so the box hugs the whole splash with no empty side bands.
      className="md:max-w-[min(1440px,calc((100svh-17rem)*1.6946))]"
    >
      {skin && (
        <div className="flex flex-col">
          {/* Art */}
          {/*
            Height capped on larger screens so the name and actions stay visible without scrolling.
            The art uses object-contain: the whole splash is always visible (never cropped);
            when the cap applies, the spare width becomes dark side bands.
          */}
          <div
            className="relative aspect-[1215/717] w-full touch-pan-y overflow-hidden bg-bg-deep md:max-h-[calc(100svh-17rem)]"
            onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
            onTouchEnd={(e) => {
              const start = touchX.current;
              touchX.current = null;
              const end = e.changedTouches[0]?.clientX;
              if (start == null || end == null || Math.abs(end - start) < 48) return;
              go(end < start ? 1 : -1);
            }}
          >
            <AnimatePresence initial={false}>
              <motion.img
                key={skin.id}
                src={splashArt(skin.championId, skin.num)}
                alt={`${skin.name} 스플래시 아트`}
                initial={{ opacity: 0, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE_CINEMATIC }}
                className="absolute inset-0 h-full w-full object-contain"
              />
            </AnimatePresence>

            {total > 1 &&
              [
                { d: -1, label: '이전 스킨', Icon: ChevronLeft, side: 'left-3 md:left-5' },
                { d: 1, label: '다음 스킨', Icon: ChevronRight, side: 'right-3 md:right-5' },
              ].map(({ d, label, Icon, side }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => go(d)}
                  aria-label={label}
                  className={`absolute top-1/2 ${side} inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-text/20 bg-bg/60 text-text backdrop-blur-md transition-colors hover:border-primary hover:text-primary md:h-12 md:w-12`}
                >
                  <Icon className="h-5 w-5" />
                </button>
              ))}
          </div>

          {/* Info */}
          <div className="flex flex-col gap-5 p-5 md:flex-row md:items-end md:justify-between md:p-7">
            <div className="min-w-0" aria-live="polite">
              {total > 1 && index != null && (
                <p className="text-data text-caption text-text-muted">
                  {index + 1} / {total}
                </p>
              )}
              <p className="mt-1 text-heading-lg text-text">{skin.name}</p>
              <p className="mt-1 text-body-sm text-text-secondary">{skin.championName}</p>
              {skin.themes.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="스킨 테마">
                  {skin.themes.map((id) => {
                    const theme = getTheme(id);
                    if (!theme) return null;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => onSelectTheme(id)}
                          className={CHIP}
                        >
                          {theme.name} 테마 보기
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <Link to={championPath(skin.championId)} className={`${CHIP} inline-flex shrink-0 items-center gap-1.5 self-start md:self-auto`}>
              {skin.championName} 상세 보기
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
