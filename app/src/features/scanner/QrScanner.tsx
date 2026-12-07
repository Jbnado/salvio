import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { parseScannedAddress } from '../../lib/address';
import { t } from '../../lib/i18n';
import { colors, family, radius } from '../../ui/theme';

type Props = { onAddress(addr: string, amount?: string): void; onCancel?(): void };

/** Full-area QR reader. Reused by the scanner, the send lesson and real-mode send. */
export function QrScanner({ onAddress, onCancel }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [invalid, setInvalid] = useState(false);
  const handled = useRef(false);

  if (!permission) return <View style={styles.fill} />;
  if (!permission.granted) {
    return (
      <View style={[styles.fill, styles.center]}>
        <Text style={styles.msg}>{t('scanner.cameraPermission')}</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>{t('scanner.allowCamera')}</Text>
        </Pressable>
        {onCancel && (
          <Pressable onPress={onCancel}>
            <Text style={styles.link}>{t('common.cancel')}</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <View style={styles.fill}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => {
          if (handled.current) return;
          const parsed = parseScannedAddress(data);
          if (!parsed) {
            setInvalid(true);
            return;
          }
          handled.current = true;
          onAddress(parsed.address, parsed.amount);
        }}
      />
      <View style={styles.overlay}>
        <Text style={styles.hint}>{invalid ? t('scanner.notAddress') : t('scanner.pointAtQr')}</Text>
        {onCancel && (
          <Pressable onPress={onCancel} style={styles.button}>
            <Text style={styles.buttonText}>{t('common.cancel')}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#000' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.bg },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 48, alignItems: 'center', gap: 16 },
  hint: { color: '#FFFFFF', fontSize: 16, fontFamily: family.semibold, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  msg: { fontSize: 16, textAlign: 'center', color: colors.text, fontFamily: family.regular },
  button: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 14, borderRadius: radius.md, minHeight: 48 },
  buttonText: { color: colors.onPrimary, fontSize: 16, fontFamily: family.bold },
  link: { color: colors.primary, fontSize: 16, fontFamily: family.semibold, textDecorationLine: 'underline' },
});
