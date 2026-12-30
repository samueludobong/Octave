import type { SymbolViewProps } from 'expo-symbols';

export type PlayerTool = 'queue' | 'pitch' | 'eq';

export const PLAYER_TOOLS: { id: PlayerTool; label: string; icon: SymbolViewProps['name'] }[] = [
  {
    id: 'queue',
    label: 'Queue',
    icon: { ios: 'list.bullet', android: 'queue_music', web: 'queue_music' },
  },
  {
    id: 'pitch',
    label: 'Pitch',
    icon: { ios: 'tuningfork', android: 'speed', web: 'speed' },
  },
  {
    id: 'eq',
    label: 'EQ',
    icon: { ios: 'slider.vertical.3', android: 'equalizer', web: 'equalizer' },
  },
];
