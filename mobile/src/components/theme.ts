import { useColorScheme } from 'react-native';

/** The same colours as the web app. */
const light = {
  page: '#eef0f4',
  surface: '#ffffff',
  ink: '#14161c',
  muted: '#5a6070',
  line: '#dadde5',
  brand: '#2743c9',
  link: '#2743c9',
  accent: '#ff5a3c',
  danger: '#b42318',
};
export type Theme = typeof light;

const dark: Theme = {
  page: '#101114',
  surface: '#191919',
  ink: '#f1f2f5',
  muted: '#a3a8b5',
  line: '#33353c',
  brand: '#2f49c4',
  link: '#9db0ff',
  accent: '#ff5a3c',
  danger: '#ff8a7a',
};

export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

export const FONT = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  bold: 'Barlow_600SemiBold',
  display: 'BarlowCondensed_700Bold',
};
