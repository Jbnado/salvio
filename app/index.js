import './polyfill'
import { registerWidgetTaskHandler } from 'react-native-android-widget'
import { widgetTaskHandler } from './src/widget/widgetTaskHandler'
import './src/background/native'
import 'expo-router/entry'

registerWidgetTaskHandler(widgetTaskHandler)
