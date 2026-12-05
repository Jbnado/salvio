import { t } from '../lib/i18n';
import { Banner } from '../ui/kit';

/** Always visible on real-mode screens: the user must never confuse mainnet with practice. */
export function RealMoneyBanner() {
  return <Banner tone="real">{t('real.banner')}</Banner>;
}
