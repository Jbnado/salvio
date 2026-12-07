import { useEffect, useState } from 'react';
import { loadPracticeMode, savePracticeMode, type PracticeMode } from '../lib/practiceWallet';

/** Practice wallet (simulated, default) or the person's own wallet on Devnet. Shared by lessons and Settings. */
let current: PracticeMode = 'sim';
let loaded: Promise<void> | null = null;
const listeners = new Set<(m: PracticeMode) => void>();

function set(m: PracticeMode) {
  current = m;
  listeners.forEach((fn) => fn(m));
}

export function usePracticeMode(): [PracticeMode, (m: PracticeMode) => void] {
  const [mode, setMode] = useState<PracticeMode>(current);
  useEffect(() => {
    listeners.add(setMode);
    loaded ??= loadPracticeMode().then(set, () => {});
    return () => void listeners.delete(setMode);
  }, []);
  return [
    mode,
    (m) => {
      set(m);
      void savePracticeMode(m);
    },
  ];
}
