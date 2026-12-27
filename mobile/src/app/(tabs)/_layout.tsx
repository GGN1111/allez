import { Tabs } from 'expo-router';
import { type ColorValue, StyleSheet, View } from 'react-native';
import { HoldMark, PlateMark } from '../../components/marks';
import { FONT, useTheme } from '../../components/theme';

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: '#cfe0d8',
        tabBarStyle: { backgroundColor: theme.brand, borderTopWidth: 0 },
        tabBarLabelStyle: { fontFamily: FONT.bold, fontSize: 13 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Climb', tabBarIcon: ({ color }) => <HoldMark size={28} color={color} bolt={theme.brand} /> }}
      />
      <Tabs.Screen name="scan" options={{ title: 'Scan', tabBarIcon: ({ color }) => <CodeMark color={color} /> }} />
      <Tabs.Screen
        name="train"
        options={{
          title: 'Train',
          tabBarIcon: ({ color }) => <PlateMark size={26} color={color} hole={theme.brand} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ color }) => <PersonMark color={color} /> }}
      />
    </Tabs>
  );
}

/** The three corner squares of a QR code. */
const CodeMark = ({ color }: { color: ColorValue }) => (
  <View style={styles.box}>
    <View style={[styles.corner, { borderColor: color }]} />
    <View style={[styles.corner, { borderColor: color, right: 0 }]} />
    <View style={[styles.corner, { borderColor: color, bottom: 0 }]} />
    <View style={[styles.dot, { backgroundColor: color }]} />
  </View>
);

const PersonMark = ({ color }: { color: ColorValue }) => (
  <View style={[styles.box, styles.person]}>
    <View style={[styles.head, { backgroundColor: color }]} />
    <View style={[styles.shoulders, { backgroundColor: color }]} />
  </View>
);

const styles = StyleSheet.create({
  box: { width: 24, height: 24 },
  corner: { position: 'absolute', width: 11, height: 11, borderWidth: 3 },
  dot: { position: 'absolute', right: 1, bottom: 1, width: 8, height: 8 },
  person: { alignItems: 'center', gap: 2 },
  head: { width: 11, height: 11, borderRadius: 6 },
  shoulders: { width: 22, height: 11, borderTopLeftRadius: 11, borderTopRightRadius: 11 },
});
