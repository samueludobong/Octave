import { Stack } from 'expo-router';

import { Brand } from '@/constants/brand';
import { useLibrary } from '@/context/library';
import { SONG_VIEWS, type SongView } from '@/data/tracks';

type SongsToolbarProps = { view: SongView; onChangeView: (view: SongView) => void };

/** Filter and import buttons. They're native bar buttons, which the system draws as Liquid Glass. */
export function SongsToolbar({ view, onChangeView }: SongsToolbarProps) {
  const { importProgress, importSongs } = useLibrary();

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Menu
          icon="line.3.horizontal.decrease"
          accessibilityLabel="Filter songs"
          tintColor={Brand.red}>
          {SONG_VIEWS.map((option) => (
            <Stack.Toolbar.MenuAction
              key={option}
              isOn={option === view}
              onPress={() => onChangeView(option)}>
              {option}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="plus"
          accessibilityLabel="Import music"
          disabled={importProgress !== null}
          onPress={importSongs}
          tintColor={Brand.red}
        />
      </Stack.Toolbar>
    </>
  );
}
