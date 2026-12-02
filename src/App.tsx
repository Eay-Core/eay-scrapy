import { Navigate, Route, Routes, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { AppShell } from './components/layout/AppShell';
import { ArticlesPage } from './components/articles/ArticlesPage';
import { SourcesPage } from './components/sources/SourcesPage';
import { ScrapePage } from './components/scrape/ScrapePage';
import { QueuePage } from './components/queue/QueuePage';
import { SettingsPage } from './components/settings/SettingsPage';
import { SplashScreen } from './components/experience/SplashScreen';
import { IntroWalkthrough } from './components/experience/IntroWalkthrough';
import { ThemeTransitionOverlay } from './components/experience/ThemeTransitionOverlay';

export function App() {
  const location = useLocation();

  return (
    <>
      <AppShell>
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <Routes location={location}>
              <Route path="/" element={<Navigate to="/articles" replace />} />
              <Route path="/articles" element={<ArticlesPage />} />
              <Route path="/sources" element={<SourcesPage />} />
              <Route path="/scrape" element={<ScrapePage />} />
              <Route path="/queue" element={<QueuePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/articles" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </AppShell>

      <SplashScreen />
      <IntroWalkthrough />
      <ThemeTransitionOverlay />
    </>
  );
}

export default App;
