import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'react-native';
import { useUniwind } from 'uniwind';

/** Mounted once at the root: with nothing mounted, Android falls back to light status bar icons in either theme. */
export function SystemBars() {
  const barTint = useUniwind().theme === 'light' ? 'dark' : 'light';

  return (
    <>
      <StatusBar animated barStyle={`${barTint}-content`} />
      <NavigationBar style={barTint} />
    </>
  );
}
