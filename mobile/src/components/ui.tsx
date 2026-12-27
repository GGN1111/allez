import { errorMessages, holdColor, holdInk } from '@allez/core';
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
import { holdCorners } from './marks';
import { BandContext, FONT, useTheme } from './theme';

const TEXT = {
  body: { fontFamily: FONT.regular, fontSize: 17, lineHeight: 24 },
  label: { fontFamily: FONT.bold, fontSize: 16, lineHeight: 22 },
  strong: { fontFamily: FONT.bold, fontSize: 18, lineHeight: 24 },
  heading: { fontFamily: FONT.display, fontSize: 20, lineHeight: 28 },
  title: { fontFamily: FONT.display, fontSize: 30, lineHeight: 38 },
  wordmark: { fontFamily: FONT.display, fontSize: 56, lineHeight: 68 },
};

export function Txt({
  kind = 'body',
  color = 'ink',
  style,
  ...props
}: TextProps & { kind?: keyof typeof TEXT; color?: 'ink' | 'muted' | 'danger' }) {
  const theme = useTheme();
  const isHeading = kind === 'heading' || kind === 'title' || kind === 'wordmark';
  return (
    <Text role={isHeading ? 'heading' : undefined} {...props} style={[TEXT[kind], { color: theme[color] }, style]} />
  );
}

/** The green area at the top of a screen. */
export function Band({ children }: { children: ReactNode }) {
  const { brand } = useTheme();
  return (
    <BandContext value={true}>
      <View style={{ backgroundColor: brand }}>
        {/* Stays green when the page is pulled down. */}
        <View style={[styles.bandAbove, { backgroundColor: brand }]} />
        <View style={[styles.column, styles.band]}>{children}</View>
      </View>
    </BandContext>
  );
}

/** A scrolling page. "footer" stays in view, above the keyboard. */
export function Screen({
  title,
  titleKind = 'title',
  lead,
  band,
  top = false,
  footer,
  children,
}: {
  title?: string;
  titleKind?: 'title' | 'wordmark';
  /** A line of facts under the title. */
  lead?: string;
  /** More for the green area, below the title. */
  band?: ReactNode;
  /** For screens without a header of their own. */
  top?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: theme.page }}>
      {/* Keeps the light status bar readable once the title has scrolled away. */}
      {top && <View style={{ height: insets.top + 1, marginBottom: -1, backgroundColor: theme.brand }} />}
      <ScrollView style={styles.fill} keyboardShouldPersistTaps="handled">
        {title && (
          <Band>
            <View>
              <Txt kind={titleKind}>{title}</Txt>
              {lead && <Txt color="muted">{lead}</Txt>}
            </View>
            {band}
          </Band>
        )}
        <View style={[styles.column, styles.page]}>{children}</View>
      </ScrollView>
      {footer && (
        <View style={[styles.footer, { backgroundColor: theme.surface, paddingBottom: insets.bottom + 16 }]}>
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Card({ style, ...props }: ViewProps) {
  const theme = useTheme();
  return <View {...props} style={[styles.card, { backgroundColor: theme.surface }, style]} />;
}

/** Tiles together on one sheet, with a line between them. */
export function TileList({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <View style={[styles.list, { backgroundColor: theme.line }]}>{children}</View>;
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
  const line = variant === 'danger' ? theme.danger : theme.ink;
  return (
    <Pressable role="button" {...props} disabled={off} style={[styles.button, grow && styles.fill, off && styles.off]}>
      {({ pressed }) => (
        <>
          {variant === 'primary' ? (
            <View style={[styles.tape, { backgroundColor: pressed ? theme.press : theme.accent }]} />
          ) : (
            <View style={[styles.outline, { borderColor: line, backgroundColor: pressed ? line : theme.surface }]} />
          )}
          <Text
            style={[
              TEXT.strong,
              styles.center,
              {
                color:
                  variant === 'primary' ? (pressed ? theme.onPress : theme.onAccent) : pressed ? theme.surface : line,
              },
            ]}
          >
            {busy ? 'Working…' : label}
          </Text>
        </>
      )}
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
      style={({ pressed }) => [styles.card, styles.row, { backgroundColor: pressed ? theme.page : theme.surface }]}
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
          { color: theme.ink, borderColor: theme.muted, backgroundColor: theme.surface },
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
  holds = false,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  scroll?: boolean;
  /** Shapes the options like holds. "colored" also fills each with the hold colour it is named after. */
  holds?: boolean | 'colored';
}) {
  const theme = useTheme();
  const chips = options.map((option, i) => {
    const selected = option.value === value;
    const colored = holds === 'colored';
    return (
      <Pressable
        key={option.value}
        role="radio"
        aria-checked={selected}
        aria-label={option.label}
        onPress={() => onChange(option.value)}
        style={[
          styles.chip,
          holds && holdCorners(i, 48 / 44),
          colored
            ? { backgroundColor: holdColor(option.label), borderColor: theme.holdEdge }
            : {
                backgroundColor: selected ? theme.ink : theme.surface,
                borderColor: selected ? theme.ink : theme.muted,
              },
        ]}
      >
        <Text
          style={[
            TEXT.strong,
            { color: colored ? holdInk(option.label) : selected ? theme.surface : theme.ink },
            colored && selected && styles.underlined,
          ]}
        >
          {colored && selected ? `✓ ${option.label}` : option.label}
        </Text>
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

export function confirmDelete(title: string, message: string, onDelete: () => void, action = 'Delete') {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onDelete },
  ]);
}

export const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { textAlign: 'center' },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 16 },
  band: { paddingTop: 16, paddingBottom: 24, gap: 16 },
  bandAbove: { position: 'absolute', left: 0, right: 0, top: -600, height: 600 },
  page: { paddingTop: 16, paddingBottom: 32, gap: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 16, gap: 12 },
  card: { padding: 16, gap: 12 },
  list: { gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: { minHeight: 48, minWidth: 48, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' },
  off: { opacity: 0.5 },
  // A strip of tape. The slant reaches 4 pixels out on both sides.
  tape: { position: 'absolute', top: 0, bottom: 0, left: 4, right: 4, transform: [{ skewX: '-8deg' }] },
  outline: { ...StyleSheet.absoluteFill, borderWidth: 2 },
  field: { gap: 6 },
  input: { minHeight: 48, borderWidth: 2, paddingHorizontal: 12, paddingVertical: 10 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', gap: 8 },
  wrap: { flexWrap: 'wrap' },
  chip: {
    minHeight: 48,
    minWidth: 56,
    paddingHorizontal: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  underlined: { textDecorationLine: 'underline' },
  stepValue: { minWidth: 36, textAlign: 'center' },
  notice: { borderWidth: 2, padding: 12 },
});
