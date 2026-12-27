import { formatGrade, holdColor, holdInk, holdShape, platesFor } from '@allez/core';
import { type ColorValue, StyleSheet, Text, View } from 'react-native';
import { FONT, useTheme } from './theme';

/** The outline of a hold, for a height of 44. */
export function holdCorners(shape: number, scale = 1) {
  const [topLeft, topRight, bottomRight, bottomLeft] = holdShape(shape);
  return {
    borderTopLeftRadius: topLeft * scale,
    borderTopRightRadius: topRight * scale,
    borderBottomRightRadius: bottomRight * scale,
    borderBottomLeftRadius: bottomLeft * scale,
  };
}

/** A grade inside a hold of its own colour. Without a colour it takes the ink colour. */
export function GradeTag({ grade, color }: { grade: number; color?: string | null }) {
  const theme = useTheme();
  return (
    <View
      accessible
      aria-label={formatGrade(grade) + (color ? `, ${color} holds` : '')}
      style={[
        styles.tag,
        holdCorners(grade),
        color
          ? { backgroundColor: holdColor(color), borderColor: theme.holdEdge }
          : { backgroundColor: theme.ink, borderColor: theme.ink },
      ]}
    >
      <Text style={[styles.tagText, { color: color ? holdInk(color) : theme.surface }]}>{formatGrade(grade)}</Text>
    </View>
  );
}

/** A number of sets on a weight plate. Decoration: the row says it in words too. */
export function SetTag({ count }: { count: number }) {
  const theme = useTheme();
  return (
    <View aria-hidden style={[styles.plate, { backgroundColor: theme.ink }]}>
      <View style={[styles.plateRing, { borderColor: theme.surface }]}>
        <Text style={[styles.plateText, { color: theme.surface }]}>{count}</Text>
      </View>
    </View>
  );
}

/** The plates that make up a weight, on a short bar. */
export function Plates({ weightKg }: { weightKg: number }) {
  const theme = useTheme();
  return (
    <View aria-hidden style={styles.bar}>
      <View style={[styles.rod, { backgroundColor: theme.muted }]} />
      {platesFor(weightKg).map(({ kg, color, size }, i) => (
        <View
          key={`${kg}-${i}`}
          style={[styles.barPlate, { height: 40 * size, backgroundColor: color, borderColor: theme.ink }]}
        />
      ))}
    </View>
  );
}

export const HoldMark = ({
  size,
  color,
  bolt,
  shape = 0,
}: {
  size: number;
  color: ColorValue;
  bolt: ColorValue;
  shape?: number;
}) => (
  <View
    style={[
      styles.center,
      { width: size, height: size * 0.85, backgroundColor: color },
      holdCorners(shape, (size * 0.85) / 44),
    ]}
  >
    <View style={{ width: size / 6, height: size / 6, borderRadius: size / 12, backgroundColor: bolt }} />
  </View>
);

export const PlateMark = ({ size, color, hole }: { size: number; color: ColorValue; hole: ColorValue }) => (
  <View style={[styles.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
    <View
      style={[
        styles.center,
        { width: size * 0.72, height: size * 0.72, borderRadius: size / 2, borderWidth: size / 18, borderColor: hole },
      ]}
    >
      <View style={{ width: size / 4, height: size / 4, borderRadius: size / 8, backgroundColor: hole }} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  tag: { width: 60, height: 44, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  tagText: { fontFamily: FONT.display, fontSize: 18, lineHeight: 24 },
  plate: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  plateRing: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateText: { fontFamily: FONT.display, fontSize: 14, lineHeight: 18 },
  bar: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 6 },
  rod: { position: 'absolute', left: 0, right: 0, height: 4 },
  barPlate: { width: 9, borderWidth: 1, borderRadius: 2 },
});
