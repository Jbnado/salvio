import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Linking } from 'react-native';
import { t } from '../lib/i18n';
import { playStoreUrls, WALLET_APPS } from '../lib/walletApps';
import { Body, Button, Card, Small } from '../ui/kit';
import { colors } from '../ui/theme';

function openStore(packageId: string) {
  const urls = playStoreUrls(packageId);
  Linking.openURL(urls.app).catch(() => Linking.openURL(urls.web));
}

/** Install a wallet from the exact Play Store listing, right where the app asks for one. */
export function WalletAppLinks() {
  return (
    <Card>
      <Body style={{ fontWeight: '700' }}>{t('walletApps.title')}</Body>
      <Small>{t('walletApps.why')}</Small>
      {WALLET_APPS.map((app) => (
        <Button
          key={app.packageId}
          kind="secondary"
          label={t('walletApps.install', { name: app.name })}
          icon={<MaterialIcons name="shop" size={20} color={colors.primary} />}
          onPress={() => openStore(app.packageId)}
        />
      ))}
      <Small>{t('walletApps.seeker')}</Small>
    </Card>
  );
}
