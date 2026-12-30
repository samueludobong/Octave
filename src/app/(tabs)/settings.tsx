import { SegmentedControl } from '@expo/ui/community/segmented-control';
import Constants from 'expo-constants';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text } from 'react-native';

import { ProSection } from '@/components/settings/pro-section';
import { SettingsGroup, SettingsRow } from '@/components/settings/settings-group';
import { Brand } from '@/constants/brand';
import { HAS_PRO_SWITCH } from '@/constants/pro';
import { useLibrary } from '@/context/library';
import { getStorageUsed } from '@/data/library-storage';
import { setTestUnlock } from '@/data/purchases';
import { SEEK_DISTANCES, setSeekDistance } from '@/data/seek-distance';
import { useTestUnlock } from '@/hooks/use-pro';
import { useSeekDistance } from '@/hooks/use-seek-distance';
import { formatSize } from '@/utils/format-size';

export default function SettingsScreen() {
  const { tracks } = useLibrary();
  const isUnlockedForTesting = useTestUnlock();
  const seekDistance = useSeekDistance();
  const songCount = tracks.length;

  const { showPro } = useLocalSearchParams<{ showPro?: string }>();
  const [storageUsed, setStorageUsed] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setStorageUsed(getStorageUsed());
    }, [])
  );

  return (
    <ScrollView
      // Starts over at the top, where Octave Pro is, whenever something locked leads here.
      key={showPro}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}
      style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        Settings
      </Text>
      <ProSection />
      <SettingsGroup title="Playback">
        <SettingsRow label="Seek distance">
          <SegmentedControl
            appearance="dark"
            values={SEEK_DISTANCES.map((distance) => `${distance}s`)}
            selectedIndex={SEEK_DISTANCES.indexOf(seekDistance)}
            onChange={(event) =>
              setSeekDistance(SEEK_DISTANCES[event.nativeEvent.selectedSegmentIndex])
            }
            style={styles.distances}
          />
        </SettingsRow>
      </SettingsGroup>
      <SettingsGroup title="Library">
        <SettingsRow label="Songs" value={String(songCount)} />
        <SettingsRow label="Storage used" value={formatSize(storageUsed)} />
      </SettingsGroup>
      <SettingsGroup title="About">
        <SettingsRow label="Lyrics from LRCLIB" onPress={() => openBrowserAsync('https://lrclib.net')} />
        <SettingsRow label="Version" value={Constants.expoConfig?.version} />
      </SettingsGroup>
      {HAS_PRO_SWITCH && (
        <SettingsGroup title="Testing">
          <SettingsRow label="Unlock Pro without buying">
            <Switch
              accessibilityLabel="Unlock Pro without buying"
              value={isUnlockedForTesting}
              onValueChange={setTestUnlock}
              trackColor={{ true: Brand.red }}
            />
          </SettingsRow>
        </SettingsGroup>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  content: {
    gap: 26,
    paddingTop: 14,
    paddingBottom: 32,
    paddingHorizontal: 16,
  },
  distances: {
    width: 200,
    height: 34,
  },
  title: {
    paddingHorizontal: 4,
    marginBottom: -8,
    color: Brand.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
});
