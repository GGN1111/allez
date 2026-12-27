import { errorMessages, formatGrade, holdColor } from '@allez/core';
import type { ReactNode } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Pressable,
  type PressableProps,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  View,
  type ViewProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT, useTheme } from './theme';

const TEXT = {
  body: { fontFamily: FONT.regular, fontSize: 17, lineHeight: 24 },
  label: { fontFamily: FONT.medium, fontSize: 16, lineHeight: 22 },
  strong: { fontFamily: FONT.bold, fontSize: 18, lineHeight: 24 },
  heading: { fontFamily: FONT.display, fontSize: 24, lineHeight: 30 },
  title: { fontFamily: FONT.display, fontSize: 38, lineHeight: 44 },
};

export function Txt({
  kind = 'body',
  color = 'ink',
  style,
  ...props
}: TextProps & { kind?: keyof typeof TEXT; color?: 'ink' | 'muted' | 'danger' | 'link' }) {
  const theme = useTheme();
  const isHeading = kind === 'heading' || kind === 'title';
  return (
    <Text role={isHeading ? 'heading' : undefined} {...props} style={[TEXT[kind], { color: theme[color] }, style]} />
  );
}

/** A scrolling page. "footer" stays in view, above the keyboard. */
export function Screen({ top = false, footer, children }: { top?: boolean; footer?: ReactNode; children: ReactNode }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.page }}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.page, { paddingTop: top ? insets.top + 16 : 16 }]}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer && (
        <View
          style={[
            styles.footer,
            { backgroundColor: theme.surface, borderColor: theme.line, paddingBottom: insets.bottom + 12 },
          ]}
        >
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Card({ style, ...props }: ViewProps) {
  const theme = useTheme();
  return <View {...props} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }, style]} />;
}

export const Row = ({ style, ...props }: ViewProps) => <View {...props} style={[styles.row, style]} />;

export function Button({
  label,
  variant = 'primary',
  busy = false,
  grow = false,
  disabled,
  ...props
}: Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  busy?: boolean;
  grow?: boolean;
}) {
  const theme = useTheme();
  const off = busy || disabled;
  return (
    <Pressable
      role="button"
      {...props}
      disabled={off}
      style={({ pressed }) => [
        styles.button,
        grow && styles.fill,
        variant === 'primary'
          ? { backgroundColor: theme.brand, borderColor: theme.brand }
          : { backgroundColor: theme.surface, borderColor: variant === 'danger' ? theme.danger : theme.line },
        { opacity: off ? 0.5 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text
        style={[
          TEXT.strong,
          styles.center,
          { color: variant === 'primary' ? '#fff' : variant === 'danger' ? theme.danger : theme.ink },
        ]}
      >
        {busy ? 'Working…' : label}
      </Text>
    </Pressable>
  );
}

/** A row in a list that opens something. */
export function Tile({ children, ...props }: Omit<PressableProps, 'style'> & { children: ReactNode }) {
  const theme = useTheme();
  return (
    <Pressable
      role="button"
      {...props}
      style={({ pressed }) => [
        styles.card,
        styles.row,
        { backgroundColor: theme.surface, borderColor: pressed ? theme.link : theme.line },
      ]}
    >
      {children}
    </Pressable>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Txt kind="label">{label}</Txt>
      <TextInput
        accessibilityLabel={label}
        {...props}
        style={[
          TEXT.body,
          styles.input,
          { color: theme.ink, borderColor: theme.line, backgroundColor: theme.surface },
          props.multiline && styles.multiline,
        ]}
      />
      {hint && <Txt color="muted">{hint}</Txt>}
    </View>
  );
}

/** One choice from a few, all visible, so that choosing takes a single tap. */
export function Choices<T extends string | number>({
  label,
  options,
  value,
  onChange,
  scroll = false,
}: {
  label: string;
  options: readonly { value: T; label: string; color?: string }[];
  value: T | null;
  onChange: (value: T) => void;
  scroll?: boolean;
}) {
  const theme = useTheme();
  const chips = options.map((option) => {
    const selected = option.value === value;
    return (
      <Pressable
        key={option.value}
        role="radio"
        aria-checked={selected}
        aria-label={option.label}
        onPress={() => onChange(option.value)}
        style={[
          styles.chip,
          {
            backgroundColor: selected ? theme.brand : theme.surface,
            borderColor: selected ? theme.brand : theme.line,
          },
        ]}
      >
        {option.color && <View style={[styles.dot, { backgroundColor: option.color, borderColor: theme.line }]} />}
        <Text style={[TEXT.strong, { color: selected ? '#fff' : theme.ink }]}>{option.label}</Text>
      </Pressable>
    );
  });
  return (
    <View style={styles.field} role="radiogroup" aria-label={label}>
      <Txt kind="label">{label}</Txt>
      {scroll ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chips}
        >
          {chips}
        </ScrollView>
      ) : (
        <View style={[styles.chips, styles.wrap]}>{chips}</View>
      )}
    </View>
  );
}

export function Stepper({
  label,
  text,
  onStep,
  canDecrease = true,
  canIncrease = true,
}: {
  label: string;
  text: string;
  onStep: (by: 1 | -1) => void;
  canDecrease?: boolean;
  canIncrease?: boolean;
}) {
  return (
    <Row>
      <Txt kind="label" style={styles.fill}>
        {label}
      </Txt>
      <Button
        variant="secondary"
        label="−"
        aria-label={`${label}: less`}
        disabled={!canDecrease}
        onPress={() => onStep(-1)}
      />
      <Txt kind="strong" style={styles.stepValue} aria-live="polite">
        {text}
      </Txt>
      <Button
        variant="secondary"
        label="+"
        aria-label={`${label}: more`}
        disabled={!canIncrease}
        onPress={() => onStep(1)}
      />
    </Row>
  );
}

export function ErrorNotice({ error }: { error: unknown }) {
  const theme = useTheme();
  if (!error) return null;
  const messages = typeof error === 'string' ? [error] : errorMessages(error);
  return (
    <View role="alert" style={[styles.notice, { borderColor: theme.danger }]}>
      {messages.map((message) => (
        <Txt key={message} color="danger">
          {message}
        </Txt>
      ))}
    </View>
  );
}

/** Like the taped label beside a start hold: the hold colour, then the grade. */
export function GradeTag({ grade, color }: { grade: number; color?: string | null }) {
  const theme = useTheme();
  return (
    <View
      accessible
      aria-label={formatGrade(grade) + (color ? `, ${color} holds` : '')}
      style={[styles.tag, { borderColor: theme.line, backgroundColor: theme.surface }]}
    >
      {color && <View style={{ width: 12, backgroundColor: holdColor(color) }} />}
      <Text style={[styles.tagText, { color: theme.ink }]}>{formatGrade(grade)}</Text>
    </View>
  );
}

export function confirmDelete(title: string, message: string, onDelete: () => void, action = 'Delete') {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onDelete },
  ]);
}

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { textAlign: 'center' },
  page: { paddingHorizontal: 16, paddingBottom: 32, gap: 16, width: '100%', maxWidth: 640, alignSelf: 'center' },
  footer: { borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  card: { borderWidth: 1, borderRadius: 8, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: {
    minHeight: 48,
    minWidth: 48,
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  field: { gap: 6 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  chip: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1 },
  stepValue: { minWidth: 36, textAlign: 'center' },
  notice: { borderWidth: 1, borderRadius: 6, padding: 12 },
  tag: { flexDirection: 'row', height: 38, borderWidth: 1, borderRadius: 4, overflow: 'hidden' },
  tagText: { fontFamily: FONT.display, fontSize: 22, lineHeight: 34, minWidth: 44, textAlign: 'center' },
});
