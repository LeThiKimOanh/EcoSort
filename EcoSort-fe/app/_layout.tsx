import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router/react-navigation";
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { ProfileProvider } from '@/contexts/profile-context';
import { SuccessToastProvider } from '@/components/ui/SuccessToast';
import { AppDialogHost } from '@/components/ui/AppDialog';
import CollectorLocationSharer from '@/components/collection/CollectorLocationSharer';
import CollectorArrivalAlert from '@/components/collection/CollectorArrivalAlert';
import NotificationSoundWatcher from '@/components/collection/NotificationSoundWatcher';
import { useColorScheme } from '@/hooks/use-color-scheme';

import '@/services/collector_location_share';

export const unstable_settings = {
  initialRouteName: '(onboarding)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ProfileProvider>
      <SuccessToastProvider>
        <CollectorLocationSharer />
        <NotificationSoundWatcher />
        <CollectorArrivalAlert />
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack
            screenOptions={{
              animation: "fade",
              animationDuration: 300,
            }}
          >
            <Stack.Screen
              name="(onboarding)"
              options={{ headerShown: false, animation: "fade", animationDuration: 300 }}
            />
            <Stack.Screen
              name="(auth)"
              options={{ headerShown: false, animation: "fade", animationDuration: 300 }}
            />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="notifications" options={{ headerShown: false }} />
            <Stack.Screen name="collector-register" options={{ headerShown: false }} />
            <Stack.Screen name="collector-subscription" options={{ headerShown: false }} />
            <Stack.Screen name="collector-payment" options={{ headerShown: false }} />
            <Stack.Screen name="offer_review" options={{ headerShown: false }} />
            <Stack.Screen name="my_pickup_posts" options={{ headerShown: false }} />
            <Stack.Screen name="chat" options={{ headerShown: false }} />
            <Stack.Screen name="scan_result_history" options={{ headerShown: false }} />
            <Stack.Screen name="collector_nearby" options={{ headerShown: false }} />
            <Stack.Screen name="collector_map" options={{ headerShown: false }} />
            <Stack.Screen name="explore_map" options={{ headerShown: false }} />
            <Stack.Screen name="collector_revoke_request" options={{ headerShown: false }} />
            <Stack.Screen name="revoke_decree" options={{ headerShown: false }} />
            <Stack.Screen name="scrap_prices" options={{ headerShown: false }} />
            <Stack.Screen name="my_collection_history" options={{ headerShown: false }} />
            <Stack.Screen name="collection_transaction" options={{ headerShown: false }} />
            <Stack.Screen name="collection_order_status" options={{ headerShown: false }} />
            <Stack.Screen name="collection_receipt" options={{ headerShown: false }} />
            <Stack.Screen name="collection_rate" options={{ headerShown: false }} />
            <Stack.Screen name="collection_rating_received" options={{ headerShown: false }} />
            <Stack.Screen name="chat_history" options={{ headerShown: false }} />
            <Stack.Screen name="support_hotline" options={{ headerShown: false }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
          <StatusBar style="auto" />
          <AppDialogHost />
        </ThemeProvider>
      </SuccessToastProvider>
    </ProfileProvider>
  );
}
