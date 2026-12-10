import { MotionConfig } from 'framer-motion';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { checkForUpdate } from './lib/checkForUpdate';
import './styles/index.css';

if (import.meta.env.PROD) void checkForUpdate();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Framer Motion follows the OS "reduce motion" setting (CSS animations already do, see index.css) */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);
