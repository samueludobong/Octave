import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { IconButton } from '@/components/now-playing/icon-button';
import { PageDots } from '@/components/now-playing/page-dots';
import { PAGER_HEIGHT, SwipePager } from '@/components/now-playing/swipe-pager';
import { usePlayer } from '@/context/player';

const OFF_COLOR = 'rgba(255,255,255,0.4)';
const ON_COLOR = '#fff';

/** Shuffle and repeat share one spot; swipe any way to switch. */
export function PlayModeSwitcher() {
  const { isShuffled, repeat, toggleShuffle, cycleRepeat } = usePlayer();
  const page = useSharedValue(0);

  return (
    <View style={styles.container}>
      <View style={styles.dots}>
        <PageDots count={2} page={page} />
      </View>
      <SwipePager page={page} width={PAGER_HEIGHT}>
        <IconButton
          icon={{ ios: 'shuffle', android: 'shuffle', web: 'shuffle' }}
          label="Shuffle"
          color={isShuffled ? ON_COLOR : OFF_COLOR}
          selected={isShuffled}
          onPress={toggleShuffle}
        />
        <IconButton
          icon={
            repeat === 'one'
              ? { ios: 'repeat.1', android: 'repeat_one', web: 'repeat_one' }
              : { ios: 'repeat', android: 'repeat', web: 'repeat' }
          }
          label={`Repeat ${repeat}`}
          color={repeat === 'off' ? OFF_COLOR : ON_COLOR}
          selected={repeat !== 'off'}
          onPress={cycleRepeat}
        />
      </SwipePager>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: PAGER_HEIGHT,
    height: PAGER_HEIGHT,
  },
  dots: {
    position: 'absolute',
    right: -2,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
});
