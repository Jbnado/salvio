import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget'
import { t } from '../lib/i18n'
import { colors } from '../ui/theme'
import { WF } from './style'

export const SCAN_WIDGET_NAME = 'Scan'

/** 1x1 shortcut: one tap from the home screen to the QR reader, to check a token by its code. */
export function ScanWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'salvio://scan?camera=1' }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: colors.bg,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <ImageWidget image={require('../../assets/widget/qr.png')} imageWidth={44} imageHeight={44} />
      <TextWidget
        text={t('widget.scanShort')}
        style={{ fontSize: 13, fontFamily: WF.word, color: colors.primary, marginTop: 6 }}
      />
    </FlexWidget>
  )
}
