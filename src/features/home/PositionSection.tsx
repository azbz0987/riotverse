import { motion } from 'framer-motion';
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

/** Short card titles on phones only, where JUNGLE / SUPPORT pushed the layout. Tablet and PC keep the full label. */
const ROLE_SHORT: Record<Role, string> = { top: 'TOP', jungle: 'JUG', mid: 'MID', adc: 'AD', support: 'SUP' };

const ROLE_NOTE: Record<Role, string> = {
  top: '고립된 라인의 일대일 · 전투사와 탱커',
  jungle: '정글 몬스터와 갱킹 · 오브젝트 주도',
  mid: '맵 중앙의 주도권 · 마법사와 암살자',
  adc: '후반 지속 화력 · 원거리 딜러',
  support: '시야와 보호 · 한타 개시',
};

function PositionCard({ role }: { role: Role }) {
  const preview = rolePreview(role);
  return (
    <Link
      to={`/champions?role=${role}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface/60 p-5 transition-[border-color,box-shadow,transform] duration-base ease-cinematic hover:-translate-y-1 hover:border-primary/70 hover:shadow-glow-primary focus-visible:border-primary md:p-6"
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top,rgb(var(--color-primary)/0.12),transparent_70%)] opacity-0 transition-opacity duration-base group-hover:opacity-100" />
      <PositionIcon role={role} className="relative h-12 w-12 text-primary transition-transform duration-slow ease-cinematic group-hover:scale-110 md:h-14 md:w-14" />
      <h3 className="relative mt-6 font-display text-heading-md uppercase tracking-[0.12em] text-text">
        <span className="md:hidden">{ROLE_SHORT[role]}</span>
        <span className="hidden md:inline">{ROLE_LABEL[role]}</span>
      </h3>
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
      <motion.ul
        variants={staggerChildren(0.07)}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '0px 0px -10% 0px' }}
        className="mt-10 grid grid-cols-2 gap-4 md:mt-12 md:grid-cols-6 md:gap-5 lg:grid-cols-5"
      >
        {ROLES.map((role) => (
          <motion.li key={role} variants={fadeUp} className="[&:nth-child(5)]:col-span-2 md:col-span-2 md:[&:nth-child(n+4)]:col-span-3 lg:col-span-1 lg:[&:nth-child(n+4)]:col-span-1">
            <PositionCard role={role} />
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}
