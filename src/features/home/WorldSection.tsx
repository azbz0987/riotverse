import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ButtonLink } from '@/components/ui/Button';
import { SafeImage } from '@/components/ui/SafeImage';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Reveal } from '@/components/motion/Reveal';
import { fadeUp, staggerChildren } from '@/components/motion/tokens';
import { REGIONS, regionChampions } from '@/lib/regions';
import type { Region } from '@/types/region';
import { resized } from './content';

function RegionTile({ region }: { region: Region }) {
  return (
    <Link
      to={`/discover?region=${region.id}`}
      aria-label={`${region.name} · 챔피언 ${regionChampions(region).length}명`}
      style={{ '--region': region.color } as CSSProperties}
      className="group relative flex aspect-[4/3] h-full flex-col justify-end overflow-hidden rounded-lg border border-border bg-surface transition-[border-color,box-shadow] duration-base ease-cinematic hover:border-[color-mix(in_srgb,var(--region)_70%,transparent)] hover:shadow-[0_18px_40px_-18px_var(--region)] focus-visible:border-primary"
    >
      {region.image && (
        <SafeImage
          src={resized(region.image, 720)}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-cinematic group-hover:scale-110"
        />
      )}
      <span aria-hidden className="absolute inset-0 bg-scrim-bottom" />
      <span className="relative min-w-0 p-4 md:p-5">
        <span className="block font-display text-[11px] uppercase tracking-[0.12em] min-[360px]:tracking-[0.2em]" style={{ color: region.color }}>
          {region.nameEn}
        </span>
        <span className="mt-1 flex items-center justify-between gap-2">
          <span className="text-heading-sm font-semibold text-text md:text-heading-md">{region.name}</span>
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-text-muted transition-[color,transform] duration-base group-hover:translate-x-1 group-hover:text-text" />
        </span>
      </span>
    </Link>
  );
}

export function WorldSection() {
  return (
    <section className="relative pt-[calc(var(--section-gap)*1.6)]">
      {/* Glow faded out on every side so no edge shows where it starts or ends */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[calc(var(--section-gap)*1.6-14rem)] -z-10 h-[44rem] bg-[radial-gradient(ellipse_50%_50%_at_50%_50%,rgb(var(--color-accent)/0.08),transparent)]" />
      <div className="container-page">
        <Reveal>
          <SectionTitle
            eyebrow="Runeterra"
            title="The World of Runeterra"
            description="마법과 전설이 살아 숨 쉬는 세계, 룬테라의 열두 지역"
            action={
              <ButtonLink to="/discover" variant="ghost" rightIcon={<ArrowRight />}>
                Discover
              </ButtonLink>
            }
          />
        </Reveal>
        <motion.ul
          variants={staggerChildren(0.05)}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '0px 0px -10% 0px' }}
          className="mt-10 grid grid-cols-2 gap-3 md:mt-12 md:grid-cols-3 md:gap-5 lg:grid-cols-4"
        >
          {REGIONS.map((r) => (
            <motion.li key={r.id} variants={fadeUp}>
              <RegionTile region={r} />
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
