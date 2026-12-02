import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import type { Article } from '../../types/engine';
import { PageHeader, SegmentedControl } from '../ui';
import { ArticleDetailPanel } from '../articles/ArticleDetailPanel';
import { DomainCrawlForm } from './DomainCrawlForm';
import { UrlScrapeForm } from './UrlScrapeForm';

type ScrapeMode = 'url' | 'crawl';

export function ScrapePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramMode = searchParams.get('mode');
  const shouldFocus = searchParams.get('focus') === '1';

  const [mode, setMode] = useState<ScrapeMode>(paramMode === 'crawl' ? 'crawl' : 'url');
  const [lastArticle, setLastArticle] = useState<Article | null>(null);

  useEffect(() => {
    if (paramMode === 'crawl' || paramMode === 'url') {
      setMode(paramMode);
    }
  }, [paramMode]);

  useEffect(() => {
    if (!shouldFocus) return;
    const targetId = mode === 'crawl' ? 'crawl-target' : 'scrape-url-input';
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.focus();
      const next = new URLSearchParams(searchParams);
      next.delete('focus');
      setSearchParams(next, { replace: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [mode, shouldFocus, searchParams, setSearchParams]);

  const handleModeChange = (nextMode: ScrapeMode) => {
    setMode(nextMode);
    const next = new URLSearchParams(searchParams);
    next.set('mode', nextMode);
    next.delete('focus');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Scrape"
        description="Extract a single URL immediately or enqueue a bounded domain crawl."
        actions={
          <SegmentedControl
            ariaLabel="Scrape workflow mode"
            value={mode}
            onChange={handleModeChange}
            options={[
              { value: 'url', label: 'Single URL' },
              { value: 'crawl', label: 'Domain crawl' },
            ]}
          />
        }
      />

      <AnimatePresence mode="wait">
        {mode === 'url' ? (
          <motion.div
            key="url-mode"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
          >
            <div className="lg:col-span-5">
              <UrlScrapeForm onResult={setLastArticle} />
            </div>
            <div className="lg:col-span-7">
              <ArticleDetailPanel article={lastArticle} />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="crawl-mode"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <DomainCrawlForm />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
