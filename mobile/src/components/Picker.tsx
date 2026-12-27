import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';
import { Button, Field, Row, styles, Txt } from './ui';

export interface Option {
  value: string | null;
  label: string;
  detail?: string;
}

/** One choice from a long list, on its own page with a search box. */
export function Picker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option[];
  value: string | null;
  onChange: (value: string | null) => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const chosen = options.find((o) => o.value === value)?.label ?? 'Choose';
  const query = search.trim().toLowerCase();
  const shown = query ? options.filter((o) => `${o.label} ${o.detail ?? ''}`.toLowerCase().includes(query)) : options;

  function choose(next: string | null) {
    onChange(next);
    close();
  }
  function close() {
    setOpen(false);
    setSearch('');
  }

  return (
    <View style={styles.field}>
      <Txt kind="label">{label}</Txt>
      <Pressable
        role="button"
        aria-label={`${label}: ${chosen}`}
        onPress={() => setOpen(true)}
        style={[styles.input, local.box, { backgroundColor: theme.surface, borderColor: theme.line }]}
      >
        <Txt numberOfLines={1} style={styles.fill}>
          {chosen}
        </Txt>
        <Txt color="link">Change</Txt>
      </Pressable>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <View style={[styles.fill, local.sheet, { backgroundColor: theme.page, paddingTop: insets.top + 16 }]}>
          <Row>
            <Txt kind="heading" style={styles.fill}>
              {label}
            </Txt>
            <Button variant="secondary" label="Cancel" onPress={close} />
          </Row>
          {options.length > 8 && <Field label="Search" value={search} onChangeText={setSearch} autoCorrect={false} />}
          <FlatList
            data={shown}
            keyExtractor={(o) => o.value ?? 'none'}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
            ListEmptyComponent={<Txt color="muted">Nothing matches.</Txt>}
            renderItem={({ item }) => (
              <Pressable
                role="button"
                onPress={() => choose(item.value)}
                style={[local.option, { borderColor: theme.line }]}
              >
                <Txt kind={item.value === value ? 'strong' : 'body'}>{item.label}</Txt>
                {item.detail && <Txt color="muted">{item.detail}</Txt>}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const local = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sheet: { paddingHorizontal: 16, gap: 16 },
  option: { minHeight: 56, paddingVertical: 10, borderBottomWidth: 1, justifyContent: 'center' },
});
