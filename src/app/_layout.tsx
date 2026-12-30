import { isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { LaunchSplash } from '@/components/launch-splash';
import { Brand } from '@/constants/brand';
import { LibraryProvider } from '@/context/library';
import { PlaybackPositionProvider } from '@/context/playback-position';
import { PlayerProvider } from '@/context/player';
import { SoundProvider } from '@/context/sound';
import { watchPurchases } from '@/data/purchases';

// Harmless React Native dev messages. Their banner can't be dismissed while the player covers it.
LogBox.ignoreLogs([
  /Sending `(onAnimatedValueUpdate|websocketMessage)` with no listeners registered/,
]);

// LaunchSplash hides it once its own copy is ready to take over.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: false });

const HAS_GLASS = isGlassEffectAPIAvailable();

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, primary: Brand.red, background: Brand.background },
};

const sheetOptions = {
  presentation: 'formSheet',
  sheetAllowedDetents: [0.5, 1] as number[],
  sheetGrabberVisible: true,
  // Clear content lets the system's glass sheet show through on iOS 26+.
  contentStyle: { backgroundColor: HAS_GLASS ? 'transparent' : Brand.surface },
} as const;

// Tall enough for all of its options, which don't fit in half the screen.
const editSheetOptions = { ...sheetOptions, sheetAllowedDetents: [0.8, 1] as number[] };

// The screen itself turns sideways for wide videos.
const videoOptions = {
  presentation: 'fullScreenModal',
  animation: 'fade',
  statusBarHidden: true,
  autoHideHomeIndicator: true,
  contentStyle: { backgroundColor: '#000' },
} as const;

// Fills the screen, so a swipe down can't throw away what was typed or tapped there.
const windowOptions = {
  presentation: 'fullScreenModal',
  animation: 'slide_from_bottom',
} as const;

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  useEffect(() => watchPurchases(), []);

  return (
    <GestureHandlerRootView>
      <ThemeProvider value={theme}>
        <LibraryProvider>
          <PlayerProvider>
            <SoundProvider>
              <PlaybackPositionProvider>
                <Stack
                  screenOptions={{
                    headerShown: false,
                    statusBarStyle: 'light',
                    orientation: 'portrait_up',
                  }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="player" />
                  <Stack.Screen name="video" options={videoOptions} />
                  <Stack.Screen name="player-tools" options={sheetOptions} />
                  <Stack.Screen name="track-info" options={sheetOptions} />
                  <Stack.Screen name="lyrics-search" options={sheetOptions} />
                  <Stack.Screen name="lyrics-edit" options={editSheetOptions} />
                  <Stack.Screen name="lyrics-notepad" options={windowOptions} />
                  <Stack.Screen name="sync-studio" options={windowOptions} />
                  <Stack.Screen name="edit-metadata" options={windowOptions} />
                </Stack>
              </PlaybackPositionProvider>
            </SoundProvider>
          </PlayerProvider>
        </LibraryProvider>
      </ThemeProvider>
      <LaunchSplash />
    </GestureHandlerRootView>
  );
}
