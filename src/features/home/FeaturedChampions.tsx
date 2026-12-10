import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROLE_CHIP_SHORT } from '@/components/champion/ChampionCard';
import { ButtonLink } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Reveal } from '@/components/motion/Reveal';
import { fadeUp, staggerChildren } from '@/components/motion/tokens';
import { championPath } from '@/lib/champions';
import { cn } from '@/lib/cn';
import { loadingArt, splashArt } from '@/lib/ddragon';
import { ROLE_LABEL, ROLE_LABEL_KO, type Champion } from '@/types/champion';
import { FEATURED_CHAMPIONS } from './content';

/**
 * Bento slots, in FEATURED_CHAMPIONS order.
 * PC (lg+): 6 columns × 2 rows — one large pick, two tall, one wide, two small.
 *   [ big  big | tall | wide wide | tall ]
 *   [ big  big | tall | sm   sm   | tall ]
 * Phones and tablets: 2 columns — the large and the wide card span both, the rest pair up (order-*).
 */
interface Slot {
  art: 'splash' | 'loading';
  /** object-position for the cropped art */
  focus: string;
  size: 'big' | 'tall' | 'wide' | 'small';
  className: string;
}

const SLOTS: Slot[] = [
  { art: 'splash', focus: '70% 20%', size: 'big', className: 'order-1 col-span-2 aspect-[4/3] md:aspect-[16/9] lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1' },
  { art: 'loading', focus: '50% 15%', size: 'tall', className: 'order-2 aspect-[3/4] lg:order-none lg:col-start-3 lg:row-span-2 lg:row-start-1' },
  { art: 'splash', focus: '60% 25%', size: 'wide', className: 'order-4 col-span-2 aspect-[16/9] md:aspect-[2/1] lg:order-none lg:col-start-4 lg:row-start-1' },
  { art: 'loading', focus: '50% 15%', size: 'tall', className: 'order-3 aspect-[3/4] lg:order-none lg:col-start-6 lg:row-span-2 lg:row-start-1' },
  { art: 'loading', focus: '50% 12%', size: 'small', className: 'order-5 aspect-[3/4] lg:order-none lg:col-start-4 lg:row-start-2' },
  { art: 'loading', focus: '50% 12%', size: 'small', className: 'order-6 aspect-[3/4] lg:order-none lg:col-start-5 lg:row-start-2' },
];

function BentoCard({ champion, slot }: { champion: Champion; slot: Slot }) {
  const { id, name, title, roles } = champion;
  const big = slot.size === 'big';

  return (
    // Gold hairline: the outer layer is the border color, the inner one is cut 1px smaller.
    <Link
      to={championPath(id)}
      aria-label={`${name}, ${title}, ${roles.map((r) => ROLE_LABEL_KO[r]).join('·')}`}
      className={cn(
        'cut-corners group relative block h-full bg-border p-px transition-colors duration-base ease-cinematic hover:bg-primary/70 focus-visible:bg-primary',
        big ? '[--cut:2.25rem]' : '[--cut:1.25rem]',
      )}
    >
      <div className={cn('cut-corners relative h-full overflow-hidden bg-surface', big ? '[--cut:2.2rem]' : '[--cut:1.2rem]')}>
        <SafeImage
          src={slot.art === 'splash' ? splashArt(id) : loadingArt(id)}
          alt=""
          loading="lazy"
          decoding="async"
          style={{ objectPosition: slot.focus }}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-slow ease-cinematic group-hover:scale-105"
        />
        <span aria-hidden className="absolute inset-0 bg-scrim-bottom" />

        {big && (
          <span className="absolute left-5 top-4 font-display text-[12px] font-bold tracking-[0.25em] text-primary md:left-6 md:top-5">
            EDITOR&apos;S PICK
          </span>
        )}

        <div aria-hidden className={cn('absolute inset-x-0 bottom-0 flex flex-col gap-1', big ? 'p-5 md:p-7' : 'p-3 md:p-4')}>
          <p className={cn('truncate text-primary/90', big ? 'text-body-sm' : 'text-caption max-[359px]:hidden')}>{title}</p>
          <h3 className={cn('truncate text-text', big ? 'text-heading-lg md:text-display-md' : 'text-heading-sm')}>{name}</h3>
          <ul className="mt-1.5 flex min-w-0 gap-1 overflow-hidden">
            {roles.map((role) => (
              <li
                key={role}
                className="shrink-0 whitespace-nowrap rounded-sm border border-text/15 bg-bg/50 px-1.5 py-[3px] font-data text-[12px] font-semibold leading-none tracking-wider text-text-secondary"
              >
                {/* Narrow PC cells (1024–1439px) also use the short label so two chips fit */}
                <span className={big ? 'md:hidden' : 'md:hidden lg:inline xl:hidden'}>{ROLE_CHIP_SHORT[role]}</span>
                <span className={big ? 'hidden md:inline' : 'hidden md:inline lg:hidden xl:inline'}>{ROLE_LABEL[role]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Link>
  );
}

export function FeaturedChampions({ id }: { id?: string }) {
  return (
    <section id={id} className="container-page scroll-mt-header pt-section">
      <Reveal>
        <SectionTitle
          eyebrow="Featured"
          title="Featured Champions"
          description="룬테라를 대표하는 여섯 챔피언"
          action={
            <ButtonLink to="/champions" variant="ghost" rightIcon={<ArrowRight />}>
              전체 챔피언
            </ButtonLink>
          }
        />
      </Reveal>
      <motion.ul
        variants={staggerChildren(0.08)}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '0px 0px -10% 0px' }}
        className="mt-10 grid grid-cols-2 gap-3 md:mt-12 md:gap-4 lg:grid-cols-6 lg:grid-rows-[repeat(2,16rem)] lg:gap-5 xl:grid-rows-[repeat(2,18rem)]"
      >
        {SLOTS.map((slot, i) => {
          const c = FEATURED_CHAMPIONS[i];
          if (!c) return null;
          return (
            <motion.li key={c.id} variants={fadeUp} className={cn('min-w-0 lg:aspect-auto', slot.className)}>
              <BentoCard champion={c} slot={slot} />
            </motion.li>
          );
        })}
      </motion.ul>
    </section>
  );
}
