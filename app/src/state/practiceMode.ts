import { useEffect } from 'react';
import { createSharedState } from '../lib/sharedState';
import { loadPracticeMode, savePracticeMode, type PracticeMode } from '../lib/practiceWallet';

/** Practice wallet (simulated, default) or the person's own wallet on Devnet. Shared by lessons and Settings. */
const mode = createSharedState<PracticeMode>('sim');
let loaded: Promise<void> | null = null;

export function usePracticeMode(): [PracticeMode, (m: PracticeMode) => void] {
  useEffect(() => {
    loaded ??= loadPracticeMode().then(mode.set, () => {});
  }, []);
  return [
    mode.use(),
    (m) => {
      mode.set(m);
      void savePracticeMode(m);
    },
  ];
}
