import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Some devices have no haptics.
const ignore = () => {};

/** Each step of something that moves under the finger. */
export function tick() {
  const feedback =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Clock_Tick)
      : Haptics.selectionAsync();
  feedback.catch(ignore);
}

/** Something has been picked up after holding it. */
export function bump() {
  const feedback =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  feedback.catch(ignore);
}

/** A press that's timed by ear, felt as soon as the finger lands. */
export function tap() {
  const feedback =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  feedback.catch(ignore);
}
