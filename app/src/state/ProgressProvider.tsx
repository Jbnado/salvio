import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { REQUIRED_IDS } from '../lessons';
import { loadLocale } from '../lib/i18n';
import { startCurrency } from './currency';
import type { Lesson } from '../lib/lessonEngine';
import { completeLesson, emptyProgress, loadProgress, type Progress, saveProgress, unlockRealMode } from '../lib/progress';

type ProgressCtx = {
  ready: boolean;
  progress: Progress;
  complete(lesson: Lesson): void;
  skipToReal(): void;
  reset(): void;
};

const Ctx = createContext<ProgressCtx | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<Progress>(emptyProgress);

  useEffect(() => {
    Promise.all([loadProgress(), loadLocale().then(startCurrency)])
      .then(([p]) => setProgress(p))
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      void saveProgress(next);
      return next;
    });
  }, []);

  const value = useMemo<ProgressCtx>(
    () => ({
      ready,
      progress,
      complete: (lesson) => update((p) => completeLesson(p, lesson, REQUIRED_IDS)),
      skipToReal: () => update(unlockRealMode),
      reset: () => update(() => emptyProgress),
    }),
    [ready, progress, update],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProgress must be used inside <ProgressProvider>');
  return v;
}
