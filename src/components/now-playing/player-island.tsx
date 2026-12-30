import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { Glass } from '@/components/now-playing/glass';
import { IconButton } from '@/components/now-playing/icon-button';
import { LoopButton } from '@/components/now-playing/loop-button';
import { PageDots } from '@/components/now-playing/page-dots';
import { PAGER_HEIGHT, SwipePager } from '@/components/now-playing/swipe-pager';
import { PLAYER_TOOLS } from '@/constants/player-tools';

const ICON_COLOR = 'rgba(255,255,255,0.75)';
const TOOLS_WIDTH = 219;
const LOOP_WIDTH = 158;

/** Swipe any way between the sheet shortcuts and the A–B loop; the glass resizes to fit. */
export function PlayerIsland() {
  const page = useSharedValue(0);

  const islandStyle = useAnimatedStyle(() => ({
    width: interpolate(page.get(), [0, 1], [TOOLS_WIDTH, LOOP_WIDTH], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.container}>
      {/* Resized on its own so the pager keeps a steady size while it scrolls. */}
      <Animated.View pointerEvents="none" style={[styles.island, islandStyle]}>
        <Glass
          tintColor="rgba(0,14,11,0.75)"
          fallbackColor="rgba(20,70,60,0.25)"
          style={styles.glass}
        />
        <View style={styles.dots}>
          <PageDots count={2} page={page} />
        </View>
      </Animated.View>
      <SwipePager page={page} width={TOOLS_WIDTH}>
        <View style={styles.tools}>
          {PLAYER_TOOLS.map(({ id, label, icon }) => (
            <IconButton
              key={id}
              icon={icon}
              label={`Open ${label}`}
              size={21}
              color={ICON_COLOR}
              onPress={() => router.push({ pathname: '/player-tools', params: { tool: id } })}
            />
          ))}
        </View>
        <View style={styles.tools}>
          <LoopButton />
          <IconButton
            icon={{ ios: 'info', android: 'info', web: 'info' }}
            label="Song info"
            size={20}
            color={ICON_COLOR}
            weight="semibold"
            onPress={() => router.push('/track-info')}
          />
        </View>
      </SwipePager>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: TOOLS_WIDTH,
    height: PAGER_HEIGHT,
    alignItems: 'center',
  },
  island: {
    position: 'absolute',
    height: PAGER_HEIGHT,
  },
  glass: {
    ...StyleSheet.absoluteFill,
    borderRadius: PAGER_HEIGHT / 2,
  },
  tools: {
    flexDirection: 'row',
    gap: 10,
  },
  dots: {
    position: 'absolute',
    right: -12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
