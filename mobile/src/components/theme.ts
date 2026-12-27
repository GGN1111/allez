import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

/** The same colours as the web app. */
const light = {
  page: '#e6ebe8',
  surface: '#ffffff',
  ink: '#10211b',
  muted: '#4a5d54',
  line: '#c3cec8',
  brand: '#0f4a3a',
  accent: '#ffc61a',
  onAccent: '#10211b',
  danger: '#b3261e',
  /** A button under the finger. */
  press: '#10211b',
  onPress: '#ffc61a',
  holdEdge: 'rgba(16, 33, 27, 0.35)',
};
export type Theme = typeof light;

const dark: Theme = {
  page: '#0b1612',
  surface: '#14241d',
  ink: '#f3f6f2',
  muted: '#b3c3ba',
  line: '#365245',
  brand: '#0e3b2e',
  accent: '#ffc61a',
  onAccent: '#10211b',
  danger: '#ff9a8c',
  press: '#f3f6f2',
  onPress: '#10211b',
  holdEdge: 'rgba(255, 255, 255, 0.4)',
};

const onBand = (theme: Theme): Theme => ({
  ...theme,
  surface: theme.brand,
  ink: '#ffffff',
  muted: '#cfe0d8',
  line: '#4d8272',
  danger: '#ffb8ae',
  press: '#ffffff',
  onPress: '#10211b',
  holdEdge: 'rgba(255, 255, 255, 0.4)',
});
const bands = { light: onBand(light), dark: onBand(dark) };

/** True inside the green area at the top of a screen, where the lettering is light. */
export const BandContext = createContext(false);

export function useTheme(): Theme {
  const inBand = useContext(BandContext);
  const isDark = useColorScheme() === 'dark';
  if (inBand) return isDark ? bands.dark : bands.light;
  return isDark ? dark : light;
}

export const FONT = {
  regular: 'AtkinsonHyperlegible_400Regular',
  bold: 'AtkinsonHyperlegible_700Bold',
  display: 'BowlbyOne_400Regular',
};
