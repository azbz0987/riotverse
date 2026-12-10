import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { SafeImage } from "@/components/ui/SafeImage";
import { Reveal } from "@/components/motion/Reveal";
import { EASE_CINEMATIC } from "@/components/motion/tokens";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { getChampion } from "@/lib/champions";
import { cn } from "@/lib/cn";
import { championIcon } from "@/lib/ddragon";
import type { Champion } from "@/types/champion";

const pick = (ids: string[]) =>
  ids.map((id) => getChampion(id)).filter((c): c is Champion => Boolean(c));
/** Example line-ups shown on the board (top → support). */
const BLUE = pick(["Ornn", "LeeSin", "Orianna", "Jinx", "Nautilus"]);
const RED = pick(["Fiora", "Sejuani", "Syndra", "Varus", "Lulu"]);
/** Example bans shown in the first scroll step. */
const BLUE_BANS = pick(["Aatrox", "Viego", "Azir", "Kaisa", "Rakan"]);
const RED_BANS = pick(["Jax", "Maokai", "Ahri", "Ezreal", "Rell"]);

/** Desktop with room to pin the section while it scrolls — same as the `pin:` Tailwind screen. */
const PIN_QUERY = "(min-width: 1024px) and (min-height: 720px)";

/** One per scroll step on desktop: ban → pick → analysis. */
const FEATURES = [
  {
    step: "Ban",
    label: "20단계 토너먼트 밴픽",
    note: "실제 대회와 같은 밴·픽 순서",
  },
  {
    step: "Pick",
    label: "AI Pick Top 3",
    note: "조합 완성도 기준 추천 챔피언",
  },
  {
    step: "Analysis",
    label: "AI 조합 분석",
    note: "시너지 · 상성 · 라인 맞대결 리포트",
  },
];

function TeamColumn({
  team,
  champions,
  banned,
}: {
  team: "blue" | "red";
  champions: Champion[];
  banned?: boolean;
}) {
  const blue = team === "blue";
  return (
    <ul className="flex flex-col gap-2.5">
      {champions.map((c, i) => (
        <motion.li
          key={c.id}
          initial={{ opacity: 0, x: blue ? -24 : 24 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{
            duration: 0.6,
            delay: 0.1 + i * 0.07,
            ease: EASE_CINEMATIC,
          }}
          className={`flex items-center gap-2 rounded-md border bg-bg/50 p-1.5 sm:gap-3 sm:p-2 ${blue ? "border-info/30" : "flex-row-reverse border-danger/30 text-right"}`}
        >
          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-sm sm:h-10 sm:w-10 md:h-12 md:w-12">
            <SafeImage
              src={championIcon(c.id)}
              loading="lazy"
              width={48}
              height={48}
              className={cn(
                "absolute inset-0 h-full w-full scale-110 object-cover",
                banned && "opacity-60 grayscale",
              )}
            />
            {banned && (
              <span
                aria-hidden
                className="absolute left-1/2 top-1/2 h-[2px] w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-danger"
              />
            )}
          </span>
          <span
            className={cn(
              "min-w-0 truncate text-[13px] sm:text-body-sm",
              banned ? "text-text-muted line-through" : "text-text",
            )}
          >
            {c.name}
          </span>
        </motion.li>
      ))}
    </ul>
  );
}

/** Blue vs red columns: the picks, or (banned) the bans. */
function Board({
  blue,
  red,
  banned,
}: {
  blue: Champion[];
  red: Champion[];
  banned?: boolean;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3 md:gap-6">
      <div>
        <p className="mb-3 font-display text-sm uppercase tracking-[0.14em] text-info">
          {banned ? "Blue Bans" : "Blue Team"}
        </p>
        <TeamColumn team="blue" champions={blue} banned={banned} />
      </div>
      <span className="font-display text-body text-text-muted sm:text-heading-lg md:text-display-sm">
        VS
      </span>
      <div>
        <p className="mb-3 text-right font-display text-sm uppercase tracking-[0.14em] text-danger">
          {banned ? "Red Bans" : "Red Team"}
        </p>
        <TeamColumn team="red" champions={red} banned={banned} />
      </div>
    </div>
  );
}

const REPORT = ["시너지", "상성", "라인 맞대결"];

/** Third step: the analysis report being written (placeholder lines, no made-up numbers). */
function AnalysisPreview() {
  const strip = (team: Champion[], blue: boolean) => (
    <ul className={cn("flex gap-1.5", !blue && "flex-row-reverse")}>
      {team.map((c) => (
        <li
          key={c.id}
          className={cn(
            "relative h-9 w-9 overflow-hidden rounded-sm border",
            blue ? "border-info/40" : "border-danger/40",
          )}
        >
          <SafeImage
            src={championIcon(c.id)}
            loading="lazy"
            width={36}
            height={36}
            className="absolute inset-0 h-full w-full scale-110 object-cover"
          />
        </li>
      ))}
    </ul>
  );
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        {strip(BLUE, true)}
        <span className="font-display text-body text-text-muted">VS</span>
        {strip(RED, false)}
      </div>
      <div className="mt-6 rounded-md border border-primary/30 bg-bg/50 p-5">
        <p className="flex items-center gap-2 font-display text-sm uppercase tracking-[0.14em] text-primary">
          <span
            aria-hidden
            className="h-2 w-2 animate-pulse rounded-full bg-accent"
          />
          AI Report
        </p>
        <ul className="mt-4 flex flex-col gap-4">
          {REPORT.map((label, i) => (
            <motion.li
              key={label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: 0.15 + i * 0.12,
                ease: EASE_CINEMATIC,
              }}
            >
              <p className="text-body-sm font-semibold text-text">{label}</p>
              <span
                aria-hidden
                className="mt-2 block h-2 w-[92%] animate-pulse rounded-full bg-surface-raised"
              />
              <span
                aria-hidden
                className="mt-1.5 block h-2 w-[64%] animate-pulse rounded-full bg-surface-raised"
              />
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Home section that sends visitors to the AI Draft Lab simulator.
 * Desktop (pin: screen): the panel stays pinned while the page scrolls through three steps —
 * ban → pick → AI analysis — and the board on the right changes with each step.
 * Tablet / phone: a regular panel with the pick board (no pinning).
 */
export function DraftLabPromo() {
  const trackRef = useRef<HTMLDivElement>(null);
  const pinned = useMediaQuery(PIN_QUERY);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setStep(v < 1 / 3 ? 0 : v < 2 / 3 ? 1 : 2),
  );

  const active = pinned ? step : -1;

  return (
    <section className="container-page pt-section">
      {/* Scroll track: tall on desktop so each step gets about one screen of scrolling */}
      <div ref={trackRef} className="pin:h-[300vh]">
        <div className="pin:sticky pin:top-header pin:flex pin:h-[calc(100vh-var(--header-height))] pin:items-center">
          <Reveal className="w-full">
            <div className="relative grid overflow-hidden rounded-lg border border-border bg-surface/60 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_0%_100%,rgb(var(--color-info)/0.14),transparent_55%),radial-gradient(ellipse_at_100%_0%,rgb(var(--color-danger)/0.12),transparent_55%)]"
              />

              {/* Copy */}
              <div className="relative flex flex-col justify-center p-6 md:p-10 lg:p-14">
                <p className="eyebrow">AI Draft Lab</p>
                <h2 className="mt-3 font-display text-display-md uppercase text-text">
                  Build Your Perfect Team
                </h2>
                <p className="mt-4 max-w-md text-body text-text-secondary">
                  실제 대회 순서 그대로 펼치는 밴픽, 그리고 AI가 짚어 내는 두
                  조합의 시너지와 상성
                </p>
                <ul className="mt-8 flex flex-col gap-4">
                  {FEATURES.map((f, i) => (
                    <li
                      key={f.label}
                      aria-current={active === i ? "step" : undefined}
                      className={cn(
                        "relative border-b border-border pb-4 transition-opacity duration-slow ease-cinematic last:border-b-0 last:pb-0",
                        active >= 0 && active !== i && "opacity-40",
                      )}
                    >
                      {active === i && (
                        <motion.span
                          layoutId="draft-step"
                          aria-hidden
                          className="absolute -left-4 bottom-4 top-0 w-0.5 bg-primary md:-left-5 lg:-left-6"
                        />
                      )}
                      <p className="font-display text-sm font-semibold uppercase tracking-[0.12em] text-primary">
                        {pinned && (
                          <span className="mr-2 text-text-muted">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                        )}
                        {f.label}
                      </p>
                      <p className="mt-1 text-body-sm text-text-secondary">
                        {f.note}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="mt-10 flex justify-end lg:justify-start">
                  <ButtonLink
                    to="/draft-lab"
                    variant="secondary"
                    size="lg"
                    rightIcon={<ArrowRight />}
                  >
                    Draft Start
                  </ButtonLink>
                </div>
              </div>

              {/* Board preview */}
              <div className="relative flex flex-col justify-center border-t border-border px-4 py-6 sm:p-6 md:p-10 lg:border-l lg:border-t-0 lg:p-14">
                {pinned ? (
                  <>
                    <p className="eyebrow mb-6">
                      Step {String(step + 1).padStart(2, "0")} ·{" "}
                      {FEATURES[step]?.step}
                    </p>
                    {/* Fixed height so the panel does not jump between steps */}
                    <div className="relative h-[22rem]">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={step}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -16 }}
                          transition={{ duration: 0.35, ease: EASE_CINEMATIC }}
                        >
                          {step === 0 && (
                            <Board blue={BLUE_BANS} red={RED_BANS} banned />
                          )}
                          {step === 1 && <Board blue={BLUE} red={RED} />}
                          {step === 2 && <AnalysisPreview />}
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  </>
                ) : (
                  <Board blue={BLUE} red={RED} />
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
