import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Linking } from 'react-native';
import { useProgress } from '../state/ProgressProvider';
import { runDailyNow, setupDaily } from './native';

const ASKED_KEY = 'notif:asked';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Registers the background task, refreshes widget/summary on launch and routes notification taps. */
export function DailySetup() {
  const { ready, progress } = useProgress();

  useEffect(() => {
    void setupDaily().catch(() => {});
    void runDailyNow();
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string') void Linking.openURL(url);
    });
    return () => sub.remove();
  }, []);

  // Ask for notifications only after the first finished lesson, once: never on first launch.
  useEffect(() => {
    if (!ready || progress.completed.length === 0) return;
    void (async () => {
      if (await AsyncStorage.getItem(ASKED_KEY)) return;
      await AsyncStorage.setItem(ASKED_KEY, '1');
      await Notifications.requestPermissionsAsync().catch(() => {});
    })();
  }, [ready, progress.completed.length]);

  return null;
}
