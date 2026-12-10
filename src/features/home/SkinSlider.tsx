import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { SafeImage } from '@/components/ui/SafeImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Reveal } from '@/components/motion/Reveal';
import { useDragScroll } from '@/hooks/useDragScroll';
import { cn } from '@/lib/cn';
import { splashArt } from '@/lib/ddragon';
import { SLIDER_SKINS, type SlideSkin } from './sliderSkins';

function SkinSlide({ item }: { item: SlideSkin }) {
  const { skin, theme } = item;
  return (
    <Link
      to={`/skins?theme=${theme.id}`}
      aria-label={`${skin.name} · ${theme.name} 테마 스킨 보기`}
      draggable={false}
      className="group relative block aspect-[1215/717] overflow-hidden rounded-lg border border-border bg-surface transition-[border-color,box-shadow] duration-base ease-cinematic hover:border-primary/70 hover:shadow-glow-primary focus-visible:border-primary"
    >
      <SafeImage
        src={splashArt(skin.championId, skin.num)}
        loading="lazy"
        draggable={false}
        width={1215}
        height={717}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-cinematic group-hover:scale-105"
      />
      <span aria-hidden className="absolute inset-0 bg-scrim-bottom" />
      <span className="absolute inset-x-0 bottom-0 p-4 md:p-5">
        <span className="block text-caption font-semibold text-primary">{theme.name}</span>
        <span className="mt-0.5 block text-body font-semibold text-text md:text-heading-sm">{skin.name}</span>
      </span>
    </Link>
  );
}

export function SkinSlider() {
  const { ref: trackRef, dragging } = useDragScroll<HTMLUListElement>();
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, [trackRef]);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update]);

  const move = (dir: 1 | -1) => {
    const el = trackRef.current;
    const card = el?.querySelector('li');
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 20), behavior: 'smooth' });
  };

  return (
    <section className="pt-section">
      <div className="container-page">
        <Reveal>
          <SectionTitle
            eyebrow="Skins"
            title="Skin Gallery"
            description="새로운 세계관 속에서 다시 태어난 챔피언들"
            action={
              <div className="flex items-center gap-3">
                <div className="hidden gap-2 md:flex">
                  <IconButton label="이전 스킨" onClick={() => move(-1)} disabled={edge.start}>
                    <ChevronLeft />
                  </IconButton>
                  <IconButton label="다음 스킨" onClick={() => move(1)} disabled={edge.end}>
                    <ChevronRight />
                  </IconButton>
                </div>
                <ButtonLink to="/skins" variant="ghost" rightIcon={<ArrowRight />}>
                  전체 갤러리
                </ButtonLink>
              </div>
            }
          />
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <ul
          ref={trackRef}
          onScroll={update}
          aria-label="대표 스킨"
          className={cn(
            dragging ? 'cursor-grabbing' : 'cursor-grab snap-x snap-mandatory',
            "mt-10 flex gap-4 overflow-x-auto scroll-px-gutter px-gutter pb-4 [scrollbar-width:none] md:mt-12 md:gap-5 xl:scroll-px-[max(var(--gutter),calc((100vw-var(--container-max))/2+var(--gutter)))] xl:px-[max(var(--gutter),calc((100vw-var(--container-max))/2+var(--gutter)))] [&::-webkit-scrollbar]:hidden",
          )}
        >
          {SLIDER_SKINS.map((item) => (
            <li key={item.skin.id} className="w-[82vw] shrink-0 snap-start sm:w-[60vw] md:w-[44vw] lg:w-[34vw] xl:w-[30rem]">
              <SkinSlide item={item} />
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
