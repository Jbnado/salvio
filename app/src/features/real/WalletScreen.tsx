import { t } from '../../lib/i18n';
import { Body, Screen, Title } from '../../ui/kit';

export function WalletScreen() {
  return (
    <Screen>
      <Title>{t('tab.wallet')}</Title>
      <Body muted>{t('common.loading')}</Body>
    </Screen>
  );
}
