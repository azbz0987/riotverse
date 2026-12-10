import type { Config } from 'tailwindcss';

/** Maps a CSS variable that holds RGB channels to a Tailwind color with opacity support. */
const rgb = (name: string) => `rgb(var(--color-${name}) / <alpha-value>)`;

/**
 * RIOTVERSE Tailwind theme. Every value points at a CSS variable in
 * src/styles/tokens.css, so tokens live in one place.
 * Components must use these names only — no raw hex values in JSX.
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    // Breakpoints: mobile < 768 · tablet 768–1023 · laptop 1024–1439 · desktop ≥ 1440
    screens: {
      sm: '480px',
      md: '768px',
      lg: '1024px',
      xl: '1440px',
    },
    extend: {
      screens: {
        /** Desktop with enough height for scroll-pinned sections (DraftLabPromo). Keep in sync with PIN_QUERY. */
        pin: { raw: '(min-width: 1024px) and (min-height: 720px)' },
      },
      colors: {
        bg: { DEFAULT: rgb('bg'), deep: rgb('bg-deep') },
        surface: {
          DEFAULT: rgb('surface'),
          raised: rgb('surface-raised'),
          overlay: rgb('surface-overlay'),
        },
        border: { DEFAULT: rgb('border'), strong: rgb('border-strong') },
        primary: {
          DEFAULT: rgb('primary'),
          hover: rgb('primary-hover'),
          pressed: rgb('primary-pressed'),
          soft: rgb('primary-soft'),
        },
        accent: {
          DEFAULT: rgb('accent'),
          hover: rgb('accent-hover'),
          soft: rgb('accent-soft'),
        },
        text: {
          DEFAULT: rgb('text'),
          secondary: rgb('text-secondary'),
          muted: rgb('text-muted'),
          inverse: rgb('text-inverse'),
        },
        success: rgb('success'),
        warning: rgb('warning'),
        danger: rgb('danger'),
        info: rgb('info'),
        difficulty: {
          easy: rgb('difficulty-easy'),
          normal: rgb('difficulty-normal'),
          hard: rgb('difficulty-hard'),
        },
      },
      fontFamily: {
        display: 'var(--font-display)',
        sans: 'var(--font-sans)',
        data: 'var(--font-data)',
      },
      // [size, { lineHeight, letterSpacing, fontWeight }]
      // Display sizes scale fluidly between mobile and desktop with clamp().
      fontSize: {
        // Every size is the original scale + 2px (0.125rem), for readability.
        'display-xl': ['clamp(2.875rem, 1.725rem + 4.8vw, 5.625rem)', { lineHeight: '1.05', letterSpacing: '0.04em', fontWeight: '700' }],
        'display-lg': ['clamp(2.375rem, 1.625rem + 3.2vw, 4.125rem)', { lineHeight: '1.1', letterSpacing: '0.04em', fontWeight: '700' }],
        'display-md': ['clamp(1.875rem, 1.425rem + 1.9vw, 2.875rem)', { lineHeight: '1.15', letterSpacing: '0.05em', fontWeight: '600' }],
        'display-sm': ['clamp(1.375rem, 1.175rem + 0.8vw, 1.875rem)', { lineHeight: '1.25', letterSpacing: '0.06em', fontWeight: '600' }],
        'heading-lg': ['clamp(1.625rem, 1.425rem + 0.8vw, 2.125rem)', { lineHeight: '1.35', letterSpacing: '-0.01em', fontWeight: '700' }],
        'heading-md': ['clamp(1.375rem, 1.275rem + 0.4vw, 1.625rem)', { lineHeight: '1.4', letterSpacing: '-0.01em', fontWeight: '700' }],
        'heading-sm': ['1.25rem', { lineHeight: '1.45', letterSpacing: '-0.005em', fontWeight: '600' }],
        // Long-form text is 1px smaller on mobile (< 768px) so lines hold more characters: see tokens.css.
        'body-lg': ['var(--fs-body-lg)', { lineHeight: '1.75', fontWeight: '400' }],
        body: ['var(--fs-body)', { lineHeight: '1.7', fontWeight: '400' }],
        'body-sm': ['1rem', { lineHeight: '1.6', fontWeight: '400' }],
        caption: ['0.9375rem', { lineHeight: '1.5', fontWeight: '400' }],
        overline: ['0.875rem', { lineHeight: '1.4', letterSpacing: '0.28em', fontWeight: '600' }],
        'data-lg': ['clamp(2.125rem, 1.725rem + 1.6vw, 3.125rem)', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '600' }],
        'data-md': ['1.375rem', { lineHeight: '1.2', letterSpacing: '-0.01em', fontWeight: '600' }],
        'data-sm': ['0.9375rem', { lineHeight: '1.3', fontWeight: '500' }],
        // Tailwind's stock sizes, +2px to match.
        xs: ['0.875rem', { lineHeight: '1.25rem' }],
        sm: ['1rem', { lineHeight: '1.5rem' }],
        base: ['1.125rem', { lineHeight: '1.75rem' }],
        lg: ['1.25rem', { lineHeight: '1.875rem' }],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        raised: 'var(--shadow-raised)',
        'glow-primary': 'var(--glow-primary)',
        'glow-accent': 'var(--glow-accent)',
      },
      backgroundImage: {
        'gradient-gold': 'var(--gradient-gold)',
        'scrim-bottom': 'var(--gradient-scrim-bottom)',
        'scrim-left': 'var(--gradient-scrim-left)',
      },
      maxWidth: {
        container: 'var(--container-max)',
      },
      spacing: {
        gutter: 'var(--gutter)',
        header: 'var(--header-height)',
        section: 'var(--section-gap)',
      },
      zIndex: {
        header: 'var(--z-header)',
        overlay: 'var(--z-overlay)',
        modal: 'var(--z-modal)',
        toast: 'var(--z-toast)',
      },
      transitionTimingFunction: {
        cinematic: 'var(--ease-cinematic)',
      },
      transitionDuration: {
        fast: '150ms',
        base: '250ms',
        slow: '500ms',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
        // Opacity only, so it never fights a centring transform.
        glow: {
          '0%, 100%': { opacity: '0.2' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s var(--ease-cinematic) infinite',
        'spin-slow': 'spin-slow 1.4s linear infinite',
        glow: 'glow 3.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
