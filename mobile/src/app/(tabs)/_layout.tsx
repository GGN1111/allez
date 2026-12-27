import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';
import { FONT, useTheme } from '../../components/theme';

const icon = (name: SymbolViewProps['name']) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <SymbolView name={name} size={26} tintColor={color} />;
  };

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.link,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.line },
        tabBarLabelStyle: { fontFamily: FONT.medium, fontSize: 13 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Climb', tabBarIcon: icon({ ios: 'figure.climbing', android: 'landscape' }) }}
      />
      <Tabs.Screen
        name="scan"
        options={{ title: 'Scan', tabBarIcon: icon({ ios: 'qrcode.viewfinder', android: 'qr_code_scanner' }) }}
      />
      <Tabs.Screen
        name="train"
        options={{ title: 'Train', tabBarIcon: icon({ ios: 'dumbbell', android: 'fitness_center' }) }}
      />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon({ ios: 'person', android: 'person' }) }} />
    </Tabs>
  );
}
