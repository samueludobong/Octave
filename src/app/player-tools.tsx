import { SegmentedControl } from '@expo/ui/community/segmented-control';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { EqPanel } from '@/components/player-tools/eq-panel';
import { PitchPanel } from '@/components/player-tools/pitch-panel';
import { QueuePanel } from '@/components/player-tools/queue-panel';
import { PLAYER_TOOLS, type PlayerTool } from '@/constants/player-tools';

export default function PlayerToolsSheet() {
  const params = useLocalSearchParams<{ tool?: PlayerTool }>();
  const [index, setIndex] = useState(() =>
    Math.max(
      PLAYER_TOOLS.findIndex((tool) => tool.id === params.tool),
      0
    )
  );
  const tool = PLAYER_TOOLS[index].id;

  return (
    // Kept as a real native view: flattened, its children break the form sheet's layout check.
    <View collapsable={false} style={styles.sheet}>
      <SegmentedControl
        appearance="dark"
        values={PLAYER_TOOLS.map(({ label }) => label)}
        selectedIndex={index}
        onChange={(event) => setIndex(event.nativeEvent.selectedSegmentIndex)}
        style={styles.tabs}
      />
      {tool === 'queue' && <QueuePanel />}
      {tool === 'pitch' && <PitchPanel />}
      {tool === 'eq' && <EqPanel />}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    paddingTop: 28,
  },
  tabs: {
    height: 36,
    marginHorizontal: 20,
    marginBottom: 12,
  },
});
