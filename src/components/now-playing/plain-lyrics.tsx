import { ScrollView, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { FadedEdges } from '@/components/now-playing/faded-edges';

const TOP_FADE = 24;
const BOTTOM_FADE = 60;

type PlainLyricsProps = { text: string; margin: number; style: StyleProp<ViewStyle> };

/** Lyrics without timing, scrolled by hand. */
export function PlainLyrics({ text, margin, style }: PlainLyricsProps) {
  return (
    <Animated.View
      entering={FadeIn.delay(180).duration(320)}
      exiting={FadeOut.duration(160)}
      style={style}>
      <FadedEdges top={TOP_FADE} bottom={BOTTOM_FADE}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingHorizontal: margin }]}>
          <Text style={styles.text}>{text}</Text>
        </ScrollView>
      </FadedEdges>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: TOP_FADE,
    // Lets the last lines scroll clear of the search button.
    paddingBottom: 80,
  },
  text: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 32,
    fontWeight: '600',
  },
});
