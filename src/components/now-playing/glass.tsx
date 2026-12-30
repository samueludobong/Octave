import { GlassView, isGlassEffectAPIAvailable, type GlassViewProps } from 'expo-glass-effect';
import { View } from 'react-native';

const HAS_GLASS = isGlassEffectAPIAvailable();

type GlassProps = GlassViewProps & {
  /** Fill used where Liquid Glass isn't available (Android, web, iOS 25 and older). */
  fallbackColor?: string;
};

/** Liquid Glass surface, always in its dark appearance, with a translucent fallback. */
export function Glass({
  fallbackColor = 'rgba(255,255,255,0.12)',
  glassEffectStyle = 'clear',
  tintColor,
  isInteractive,
  style,
  ...rest
}: GlassProps) {
  if (!HAS_GLASS) {
    return <View style={[{ backgroundColor: fallbackColor }, style]} {...rest} />;
  }
  return (
    <GlassView
      colorScheme="dark"
      glassEffectStyle={glassEffectStyle}
      tintColor={tintColor}
      isInteractive={isInteractive}
      style={style}
      {...rest}
    />
  );
}
