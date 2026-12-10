import { motion, type MotionStyle } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PositionIcon } from '@/components/ui/PositionIcon';
import { SafeImage } from '@/components/ui/SafeImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Reveal } from '@/components/motion/Reveal';
import { fadeUp, staggerChildren } from '@/components/motion/tokens';
import { championIcon } from '@/lib/ddragon';
import { ROLES, ROLE_LABEL, ROLE_LABEL_KO, type Role } from '@/types/champion';
import { roleCount, rolePreview } from './content';

const ROLE_NOTE: Record<Role, string> = {
  top: '고립된 라인의 일대일 · 전투사와 탱커',
  jungle: '정글 몬스터와 갱킹 · 오브젝트 주도',
  mid: '맵 중앙의 주도권 · 마법사와 암살자',
  adc: '후반 지속 화력 · 원거리 딜러',
  support: '시야와 보호 · 한타 개시',
};

/**
 * PC (lg+): each card sits where the role plays on Summoner's Rift —
 * top lane at the top-left corner, mid in the center, bot (ADC + support) at the bottom-right,
 * jungle between top and mid. x / y are the card's top-left corner as a share of the map.
 */
const MAP_POS: Record<Role, { x: string; y: string }> = {
  top: { x: '3.5%', y: '4%' },
  jungle: { x: '22%', y: '47%' },
  mid: { x: '41%', y: '28%' },
  adc: { x: '62%', y: '52%' },
  support: { x: '81%', y: '52%' },
};

/** Simplified Rift drawn behind the cards on PC: lanes, river, both bases. */
function RiftMap() {
  const label = 'absolute font-display text-[11px] font-semibold tracking-[0.25em]';
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden rounded-lg border border-primary/25 bg-surface/40 lg:block">
      <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="rift-river" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgb(var(--color-accent))" stopOpacity="0" />
            <stop offset="0.5" stopColor="rgb(var(--color-accent))" stopOpacity="0.2" />
            <stop offset="1" stopColor="rgb(var(--color-accent))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* River: top-left to bottom-right */}
        <path d="M0 0 L1000 600" stroke="url(#rift-river)" strokeWidth="70" />
        {/* Lanes from the blue base (bottom-left) to the red base (top-right) */}
        <g fill="none" className="stroke-primary/45" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round">
          <path d="M40 560 L40 40 L960 40" vectorEffect="non-scaling-stroke" />
          <path d="M40 560 L960 560 L960 40" vectorEffect="non-scaling-stroke" />
          <path d="M40 560 L960 40" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      {/* Bases as HTML so they stay round on any map width */}
      <span className="absolute bottom-[6.7%] left-[4%] h-8 w-8 -translate-x-1/2 translate-y-1/2 rounded-full border border-info bg-info/30" />
      <span className="absolute right-[4%] top-[6.7%] h-8 w-8 -translate-y-1/2 translate-x-1/2 rounded-full border border-danger bg-danger/30" />
      <span className={`${label} bottom-[2.5%] left-[3%] text-info`}>BLUE BASE</span>
      <span className={`${label} right-[3%] top-[2.5%] text-danger`}>RED BASE</span>
      <span className={`${label} left-1/2 top-[3.2%] -translate-x-1/2 text-primary/60`}>TOP LANE</span>
      <span className={`${label} bottom-[3.2%] left-1/2 -translate-x-1/2 text-primary/60`}>BOT LANE</span>
    </div>
  );
}

function PositionCard({ role }: { role: Role }) {
  const preview = rolePreview(role);
  return (
    <Link
      to={`/champions?role=${role}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface/60 p-5 lg:bg-surface/90 lg:backdrop-blur-sm transition-[border-color,box-shadow,transform] duration-base ease-cinematic hover:-translate-y-1 hover:border-primary/70 hover:shadow-glow-primary focus-visible:border-primary md:p-6"
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top,rgb(var(--color-primary)/0.12),transparent_70%)] opacity-0 transition-opacity duration-base group-hover:opacity-100" />
      <PositionIcon role={role} className="relative h-12 w-12 text-primary transition-transform duration-slow ease-cinematic group-hover:scale-110 md:h-14 md:w-14" />
      <h3 className="relative mt-6 font-display text-heading-md uppercase tracking-[0.12em] text-text">{ROLE_LABEL[role]}</h3>
      <p className="relative mt-1 text-body-sm text-text-secondary">
        {ROLE_LABEL_KO[role]} · <span className="text-data">{roleCount(role)}</span>명
      </p>
      <p className="relative mt-3 text-caption text-text-muted">{ROLE_NOTE[role]}</p>

      <div className="relative mt-auto flex items-center justify-between gap-3 pt-6">
        <ul className="flex -space-x-2">
          {preview.map((c) => (
            <li key={c.id} className="relative h-9 w-9 overflow-hidden rounded-full border-2 border-surface bg-surface-raised">
              <SafeImage src={championIcon(c.id)} alt={c.name} loading="lazy" width={36} height={36} className="absolute inset-0 h-full w-full scale-110 object-cover" />
            </li>
          ))}
        </ul>
        <ArrowRight aria-hidden className="h-4 w-4 text-text-muted transition-[color,transform] duration-base group-hover:translate-x-1 group-hover:text-primary" />
      </div>
    </Link>
  );
}

export function PositionSection() {
  return (
    <section className="container-page pt-section">
      <Reveal>
        <SectionTitle eyebrow="Positions" title="Choose Your Lane" description="다섯 포지션으로 찾아보는 챔피언" />
      </Reveal>
      {/* Phones / tablets: card grid. PC: cards placed on the Rift map. */}
      <div className="relative mt-10 md:mt-12 lg:h-[46rem]">
        <RiftMap />
        <motion.ul
          variants={staggerChildren(0.07)}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          className="grid grid-cols-2 gap-4 md:grid-cols-6 md:gap-5 lg:block"
        >
          {ROLES.map((role) => (
            <motion.li
              key={role}
              variants={fadeUp}
              style={{ '--x': MAP_POS[role].x, '--y': MAP_POS[role].y } as MotionStyle}
              className="[&:nth-child(5)]:col-span-2 md:col-span-2 md:[&:nth-child(n+4)]:col-span-3 lg:absolute lg:left-[var(--x)] lg:top-[var(--y)] lg:w-[17.5%]"
            >
              <PositionCard role={role} />
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
