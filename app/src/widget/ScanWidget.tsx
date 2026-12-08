import { FlexWidget, ImageWidget, TextWidget } from 'react-native-android-widget'
import { t } from '../lib/i18n'
import { colors } from '../ui/theme'
import { WF } from './style'

export const SCAN_WIDGET_NAME = 'Scan'

/** 1x1 shortcut: the Salvio shield, one tap from the home screen to the token scanner. */
export function ScanWidget() {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'salvio://scan' }}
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
      <ImageWidget image={require('../../assets/widget/shield.png')} imageWidth={40} imageHeight={47} />
      <TextWidget
        text={t('widget.scanShort')}
        style={{ fontSize: 13, fontFamily: WF.word, color: colors.primary, marginTop: 6 }}
      />
    </FlexWidget>
  )
}
