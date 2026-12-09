import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { PageLoader } from '@/components/ui/Loading';
import { ChampionDetailPage } from '@/pages/ChampionDetailPage';
import { ChampionsPage } from '@/pages/ChampionsPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';

// The skins page carries ~2,000 entries of data: load it only when visited.
const SkinsPage = lazy(() => import('@/pages/SkinsPage').then((m) => ({ default: m.SkinsPage })));
const DraftLabPage = lazy(() => import('@/pages/DraftLabPage').then((m) => ({ default: m.DraftLabPage })));
const DiscoverPage = lazy(() => import('@/pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })));
const DesignSystemPreview = lazy(() =>
  import('@/preview/DesignSystemPreview').then((m) => ({ default: m.DesignSystemPreview })),
);

/**
 * Routes so far:
 * - /                 MAIN page
 * - /champions        CHAMPIONS list
 * - /champions/:id    CHAMPION DETAIL (one template, data per champion)
 * - /skins            SKINS gallery
 * - /discover         DISCOVER (Runeterra regions, ?region=<slug>)
 * - /draft-lab        AI DRAFT LAB (ban/pick simulator)
 * - /design-system    design tokens and UI kit reference
 * - everything else   404
 */
export function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <Header />
        <main className="pt-header">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/champions" element={<ChampionsPage />} />
              <Route path="/champions/:id" element={<ChampionDetailPage />} />
              <Route path="/skins" element={<SkinsPage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/draft-lab" element={<DraftLabPage />} />
              <Route path="/design-system" element={<DesignSystemPreview />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </main>
        <Footer githubUrl="https://github.com/azbz0987/riotverse" />
    </BrowserRouter>
  );
}
