import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePreferences } from '../../hooks/usePreferences';
import { getAsciiPaletteMeta } from '../../lib/asciiPalettes';
import type { ThemeMode } from '../../types/settings';

const ASCII_GLYPHS = '+-|/\\[]{}#*=:01><~';

function buildAsciiCurtainRows(rows = 24, cols = 88): string[] {
  const lines: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    let line = '';
    for (let c = 0; c < cols; c += 1) {
      const idx = (r * 13 + c * 7 + (r ^ c)) % ASCII_GLYPHS.length;
      line += ASCII_GLYPHS[idx];
    }
    lines.push(line);
  }
  return lines;
}

const MODE_LABEL: Record<ThemeMode, string> = {
  light: 'LIGHT WORKSPACE',
  dark: 'DARK WORKSPACE',
  ascii: 'FULL ASCII MODE',
};

export function ThemeTransitionOverlay() {
  const { themeTransition } = usePreferences();
  const asciiRows = useMemo(() => buildAsciiCurtainRows(), []);

  const asciiMeta = themeTransition
    ? getAsciiPaletteMeta(themeTransition.targetAsciiPalette)
    : null;

  return (
    <AnimatePresence>
      {themeTransition?.active && (
        <motion.div
          key={themeTransition.key}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
          initial={{ opacity: 1 }}
          animate={{ opacity: [1, 1, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.74, times: [0, 0.62, 1], ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Radial expanding theme curtain from click origin */}
          <motion.div
            className={`absolute inset-0 flex items-center justify-center ${
              themeTransition.targetTheme === 'dark'
                ? 'bg-slate-950 text-slate-100'
                : themeTransition.targetTheme === 'light'
                  ? 'bg-slate-50 text-slate-900'
                  : ''
            }`}
            style={
              themeTransition.targetTheme === 'ascii' && asciiMeta
                ? { backgroundColor: asciiMeta.bg, color: asciiMeta.accent }
                : undefined
            }
            initial={{
              clipPath: `circle(0% at ${themeTransition.origin.x}px ${themeTransition.origin.y}px)`,
            }}
            animate={{
              clipPath: `circle(155% at ${themeTransition.origin.x}px ${themeTransition.origin.y}px)`,
            }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          >
            {themeTransition.targetTheme === 'ascii' && asciiMeta ? (
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
                <pre
                  className="select-none font-mono text-xs leading-6 tracking-widest opacity-20"
                  style={{ color: asciiMeta.accent }}
                >
                  {asciiRows.join('\n')}
                </pre>
                <motion.div
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: [0, 1, 1, 0], scale: [0.94, 1, 1, 1.03] }}
                  transition={{ duration: 0.68, times: [0, 0.25, 0.7, 1] }}
                  className="absolute border border-dashed px-6 py-3 font-mono text-sm font-semibold tracking-wider"
                  style={{
                    backgroundColor: asciiMeta.bg,
                    borderColor: asciiMeta.border,
                    color: asciiMeta.accent,
                  }}
                >
                  [ {MODE_LABEL.ascii} · {asciiMeta.label.toUpperCase()} ]
                </motion.div>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: [0, 1, 0], y: [6, 0, -4] }}
                transition={{ duration: 0.62, times: [0, 0.35, 1] }}
                className="font-mono text-xs font-medium tracking-[0.2em] opacity-60"
              >
                {MODE_LABEL[themeTransition.targetTheme]}
              </motion.div>
            )}
          </motion.div>

          {/* Expanding shockwave ring at click origin */}
          <motion.div
            className="absolute rounded-full border-2"
            style={{
              left: themeTransition.origin.x,
              top: themeTransition.origin.y,
              translateX: '-50%',
              translateY: '-50%',
              borderColor:
                themeTransition.targetTheme === 'ascii' && asciiMeta
                  ? asciiMeta.accent
                  : themeTransition.targetTheme === 'dark'
                    ? 'rgba(96, 165, 250, 0.6)'
                    : 'rgba(37, 99, 235, 0.45)',
            }}
            initial={{ width: 16, height: 16, opacity: 0.85 }}
            animate={{ width: 1600, height: 1600, opacity: 0 }}
            transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1] }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
