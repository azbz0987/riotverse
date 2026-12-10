import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { ChampionCard } from '@/components/champion/ChampionCard';
import { ButtonLink } from '@/components/ui/Button';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { Reveal } from '@/components/motion/Reveal';
import { fadeUp, staggerChildren } from '@/components/motion/tokens';
import { FEATURED_CHAMPIONS } from './content';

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
        className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 md:mt-12 md:gap-5 xl:grid-cols-6"
      >
        {FEATURED_CHAMPIONS.map((c) => (
          <motion.li key={c.id} variants={fadeUp}>
            <ChampionCard champion={c} />
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}
